import type { PrismaClient } from '../../generated/prisma';

import { ERASED_EMAIL_SUFFIX } from '../modules/users/utils/erased-user.util';
import { BOOTSTRAP_USER_IDS } from './bootstrap-users.seed.data';

const OPEN_LISTING_STATUSES = [
  'draft',
  'pending_review',
  'active',
  'paused',
  'reserved',
  'flagged',
  'under_investigation',
  'suspended_seller',
] as const;

export interface EraseUserByEmailOptions {
  email: string;
  dryRun?: boolean;
}

export interface EraseUserByEmailResult {
  dryRun: boolean;
  email: string;
  userId: string;
  previousRole: string;
  previousStatus: string;
  anonymizedEmail: string;
  demotedToRole: string;
  endedListings: number;
  revokedSessions: number;
  clearedPendingRegistration: boolean;
}

/**
 * Ops helper: demote a non–super-admin account and anonymize it so the email/phone
 * can be used again for public registration (same effect as GDPR self-delete,
 * but allowed for ADMIN panel operators).
 */
export async function eraseUserByEmail(
  prisma: PrismaClient,
  options: EraseUserByEmailOptions,
): Promise<EraseUserByEmailResult> {
  const email = options.email.trim().toLowerCase();
  if (!email || !email.includes('@')) {
    throw new Error('TARGET_EMAIL must be a valid email address');
  }

  const dryRun = options.dryRun ?? process.env.DRY_RUN === '1';

  const user = await prisma.user.findFirst({
    where: { email: { equals: email, mode: 'insensitive' } },
    include: {
      primaryRole: { select: { code: true } },
      profile: { select: { phone: true } },
      settings: { select: { deletionRequestedAt: true } },
    },
  });

  if (!user) {
    throw new Error(`No user found for email: ${email}`);
  }

  if (user.id === BOOTSTRAP_USER_IDS.SUPER_ADMIN || user.primaryRole.code === 'SUPER_ADMIN') {
    throw new Error('Refusing to erase SUPER_ADMIN / bootstrap super-admin account');
  }

  const memberRole = await prisma.role.findUnique({ where: { code: 'MEMBER' } });
  if (!memberRole) {
    throw new Error('MEMBER role is missing — run RBAC seed first');
  }

  const pendingCount = await prisma.pendingRegistration.count({
    where: { email: { equals: email, mode: 'insensitive' } },
  });
  const openListingCount = await prisma.listing.count({
    where: { sellerId: user.id, status: { in: [...OPEN_LISTING_STATUSES] } },
  });
  const sessionCount = await prisma.authSession.count({
    where: { userId: user.id, revokedAt: null },
  });

  const anonymizedEmail = `deleted-${user.id}${ERASED_EMAIL_SUFFIX}`;

  const preview: EraseUserByEmailResult = {
    dryRun,
    email: user.email,
    userId: user.id,
    previousRole: user.primaryRole.code,
    previousStatus: user.status,
    anonymizedEmail,
    demotedToRole: 'MEMBER',
    endedListings: openListingCount,
    revokedSessions: sessionCount,
    clearedPendingRegistration: pendingCount > 0,
  };

  if (dryRun) {
    return preview;
  }

  const now = new Date();

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: user.id },
      data: {
        status: 'inactive',
        email: anonymizedEmail,
        displayName: 'Deleted user',
        avatarUrl: null,
        passwordHash: null,
        primaryRoleId: memberRole.id,
        emailVerifiedAt: null,
        phoneVerifiedAt: null,
        emailVerified: false,
        phoneVerified: false,
        idVerified: false,
        profileCompleted: false,
        sellerStatus: 'unverified',
        verificationRequestedAt: null,
        verificationCompletedAt: null,
        verificationRejectedReason: null,
        sellerOnboardingStartedAt: null,
      },
    });

    if (user.profile) {
      await tx.userProfile.update({
        where: { userId: user.id },
        data: {
          bio: null,
          address: null,
          location: null,
          phone: null,
          dateOfBirth: null,
          legalName: null,
          businessName: null,
          registeredCompanyName: null,
          croNumber: null,
          businessWebsite: null,
          businessLogoUrl: null,
          storeBannerUrl: null,
          latitude: null,
          longitude: null,
        },
      });
    }

    await tx.userSettings.upsert({
      where: { userId: user.id },
      create: { userId: user.id, deletionRequestedAt: now },
      update: { deletionRequestedAt: now },
    });

    await tx.listing.updateMany({
      where: { sellerId: user.id, status: { in: [...OPEN_LISTING_STATUSES] } },
      data: { status: 'ended', endedAt: now },
    });

    await tx.deviceToken.deleteMany({ where: { userId: user.id } });
    await tx.authSession.updateMany({
      where: { userId: user.id, revokedAt: null },
      data: { revokedAt: now },
    });

    if (pendingCount > 0) {
      await tx.pendingRegistration.deleteMany({
        where: { email: { equals: email, mode: 'insensitive' } },
      });
    }

    await tx.userAuditLog.create({
      data: {
        actorId: null,
        targetUserId: user.id,
        eventType: 'deletion_requested',
        metadata: {
          reason: 'ops_erase_user_by_email',
          previousEmail: user.email,
          previousRole: user.primaryRole.code,
        },
      },
    });
  });

  return { ...preview, dryRun: false };
}
