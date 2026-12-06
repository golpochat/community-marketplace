import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';

import type { RbacRole, User, UserBan } from '@community-marketplace/types';
import { MARKETPLACE_ROLES } from '@community-marketplace/types';
import {
  adminUserListQuerySchema,
  banUserSchema,
  suspendUserSchema,
  updateMarketplaceUserStatusSchema,
} from '@community-marketplace/validation';

import { AuthorizationService } from '../../../common/authorization/authorization.service';
import { assertBootstrapSuperAdminImmutable } from '../../../common/constants/bootstrap-users';
import { assertNoMarketplaceToOperatorPromotion } from '../../../common/constants/role-assignment.policy';
import { PrismaService } from '../../../database/prisma.service';
import { SessionService } from '../../auth/services/session.service';
import { isAuthenticationBlockedStatus } from '../../auth/utils/user-auth-status';
import { mapUser, mapUserProfile, userProfileInclude } from '../mappers/user.mapper';
import { excludeErasedUsers } from '../utils/erased-user.util';
import { UserAuditService } from './user-audit.service';

const MARKETPLACE_USER_ROLES = MARKETPLACE_ROLES;

@Injectable()
export class UsersAdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: UserAuditService,
    private readonly authorization: AuthorizationService,
    private readonly sessionService: SessionService,
  ) {}

  async listUsers(query: unknown, actorRole: RbacRole) {
    const parsed = adminUserListQuerySchema.parse(query ?? {});
    const page = parsed.page ?? 1;
    const limit = parsed.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.UserWhereInput = {
      AND: [
        excludeErasedUsers(),
        {
          ...(parsed.status ? { status: parsed.status } : {}),
          ...this.buildRoleScope(actorRole, parsed.role),
          ...(parsed.search
            ? {
                OR: [
                  { email: { contains: parsed.search, mode: 'insensitive' } },
                  { displayName: { contains: parsed.search, mode: 'insensitive' } },
                  { profile: { phone: { contains: parsed.search } } },
                ],
              }
            : {}),
          ...(parsed.verificationStatus
            ? {
                verifications: {
                  some: { status: parsed.verificationStatus },
                },
              }
            : {}),
        },
      ],
    };

    const [rows, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        include: userProfileInclude,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      data: rows.map((row) => mapUserProfile(row)),
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async getUserDetails(userId: string, actorRole: RbacRole) {
    await this.assertCanViewUser(actorRole, userId);

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        ...userProfileInclude,
        bans: { where: { liftedAt: null }, orderBy: { createdAt: 'desc' }, take: 5 },
        settings: true,
      },
    });
    if (!user) throw new NotFoundException('User not found');

    return {
      profile: mapUserProfile(user),
      activeBans: user.bans.map((ban) => this.mapBan(ban)),
      settings: user.settings
        ? {
            deletionRequestedAt: user.settings.deletionRequestedAt?.toISOString(),
          }
        : null,
    };
  }

  async suspendUser(actorId: string, actorRole: RbacRole, input: unknown) {
    const parsed = suspendUserSchema.parse(input);
    await this.assertCanManageUser(actorId, actorRole, parsed.userId);

    await this.prisma.user.update({
      where: { id: parsed.userId },
      data: { status: 'suspended' },
    });

    await this.sessionService.revokeAllForUser(parsed.userId);

    await this.audit.record('user_suspended', actorId, parsed.userId, { reason: parsed.reason });
    return { userId: parsed.userId, status: 'suspended' };
  }

  async unsuspendUser(actorId: string, actorRole: RbacRole, userId: string) {
    await this.assertCanManageUser(actorId, actorRole, userId);

    await this.prisma.user.update({
      where: { id: userId },
      data: { status: 'active' },
    });

    await this.audit.record('user_unsuspended', actorId, userId);
    return { userId, status: 'active' };
  }

  async updateMarketplaceUserStatus(actorId: string, actorRole: RbacRole, userId: string, input: unknown) {
    const parsed = updateMarketplaceUserStatusSchema.parse(input);
    await this.assertCanManageUser(actorId, actorRole, userId);

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    if (user.status === 'suspended') {
      throw new ForbiddenException(
        parsed.status === 'active'
          ? 'Use Reinstate to restore a suspended account'
          : 'Reinstate the account before changing inactive/active status',
      );
    }

    const previousStatus = user.status;
    if (previousStatus === parsed.status) {
      return { userId, status: parsed.status, previousStatus };
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: { status: parsed.status },
    });

    if (isAuthenticationBlockedStatus(parsed.status)) {
      await this.sessionService.revokeAllForUser(userId);
    }

    await this.audit.record('status_changed', actorId, userId, {
      previousStatus,
      status: parsed.status,
      ...(parsed.reason?.trim() ? { reason: parsed.reason.trim() } : {}),
    });

    return { userId, status: parsed.status, previousStatus };
  }

  async banUser(actorId: string, actorRole: RbacRole, input: unknown) {
    const parsed = banUserSchema.parse(input);
    await this.assertCanManageUser(actorId, actorRole, parsed.userId);

    const ban = await this.prisma.userBan.create({
      data: {
        userId: parsed.userId,
        type: parsed.type,
        reason: parsed.reason,
        bannedById: actorId,
        expiresAt: parsed.expiresAt ? new Date(parsed.expiresAt) : null,
      },
    });

    await this.prisma.user.update({
      where: { id: parsed.userId },
      data: { status: 'suspended' },
    });

    await this.sessionService.revokeAllForUser(parsed.userId);

    await this.audit.record('user_banned', actorId, parsed.userId, {
      banId: ban.id,
      type: parsed.type,
      reason: parsed.reason,
    });

    return this.mapBan(ban);
  }

  async unbanUser(actorId: string, actorRole: RbacRole, userId: string, banId: string) {
    await this.assertCanManageUser(actorId, actorRole, userId);

    const ban = await this.prisma.userBan.findFirst({
      where: { id: banId, userId, liftedAt: null },
    });
    if (!ban) throw new NotFoundException('Active ban not found');

    await this.prisma.userBan.update({
      where: { id: banId },
      data: { liftedAt: new Date() },
    });

    const activeBans = await this.prisma.userBan.count({
      where: { userId, liftedAt: null },
    });
    if (activeBans === 0) {
      await this.prisma.user.update({
        where: { id: userId },
        data: { status: 'active' },
      });
    }

    await this.audit.record('user_unbanned', actorId, userId, { banId });
    return { userId, banId, lifted: true };
  }

  async updatePrimaryRole(
    actorId: string,
    actorRole: RbacRole,
    userId: string,
    roleId: string,
    role: RbacRole,
  ): Promise<User> {
    await this.assertCanManageUser(actorId, actorRole, userId);

    const target = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { primaryRole: true },
    });
    if (!target) throw new NotFoundException('User not found');

    const nextRole = await this.prisma.role.findUnique({ where: { id: roleId } });
    if (!nextRole) throw new NotFoundException('Role not found');

    assertNoMarketplaceToOperatorPromotion(target.primaryRole.code, nextRole.code);

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: { primaryRoleId: roleId },
      include: { primaryRole: true },
    });

    await this.audit.record('role_changed', actorId, userId, { role });
    return mapUser(updated);
  }

  private buildRoleScope(
    actorRole: RbacRole,
    requestedRole?: RbacRole,
  ): Pick<Prisma.UserWhereInput, 'primaryRole'> {
    if (actorRole === 'SUPER_ADMIN') {
      return requestedRole ? { primaryRole: { code: requestedRole } } : {};
    }

    const scopedRole =
      requestedRole &&
      (MARKETPLACE_USER_ROLES as readonly RbacRole[]).includes(requestedRole)
        ? requestedRole
        : undefined;

    return {
      primaryRole: scopedRole
        ? { code: scopedRole }
        : { code: { in: [...MARKETPLACE_USER_ROLES] } },
    };
  }

  private async assertCanViewUser(actorRole: RbacRole, targetUserId: string) {
    if (actorRole === 'SUPER_ADMIN') return;

    const target = await this.prisma.user.findUnique({
      where: { id: targetUserId },
      include: { primaryRole: true },
    });
    if (!target) throw new NotFoundException('User not found');

    const targetRole = target.primaryRole.code as RbacRole;
    if (targetRole === 'SUPER_ADMIN' || targetRole === 'ADMIN') {
      throw new NotFoundException('User not found');
    }
  }

  private async assertCanManageUser(actorId: string, actorRole: RbacRole, targetUserId: string) {
    assertBootstrapSuperAdminImmutable(targetUserId);

    const target = await this.prisma.user.findUnique({
      where: { id: targetUserId },
      include: { primaryRole: true },
    });
    if (!target) throw new NotFoundException('User not found');

    const targetRole = target.primaryRole.code as RbacRole;

    if (actorRole === 'SUPER_ADMIN') return;

    if (targetRole === 'SUPER_ADMIN' || targetRole === 'ADMIN') {
      throw new ForbiddenException('Only SUPER_ADMIN can manage admin accounts');
    }

    if (actorRole === 'ADMIN') {
      const allowed = await this.authorization.userHasAllPermissions(
        { id: actorId, role: actorRole, primaryRoleId: '' },
        ['manage_users'],
      );
      if (allowed) return;
    }

    throw new ForbiddenException('Insufficient permissions to manage this user');
  }

  private mapBan(ban: {
    id: string;
    userId: string;
    type: string;
    reason: string | null;
    bannedById: string | null;
    expiresAt: Date | null;
    liftedAt: Date | null;
    createdAt: Date;
  }): UserBan {
    return {
      id: ban.id,
      userId: ban.userId,
      type: ban.type as UserBan['type'],
      reason: ban.reason ?? undefined,
      bannedById: ban.bannedById ?? undefined,
      expiresAt: ban.expiresAt?.toISOString(),
      liftedAt: ban.liftedAt?.toISOString(),
      createdAt: ban.createdAt.toISOString(),
    };
  }
}
