import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  emailChangeSendOtpSchema,
  emailChangeVerifySchema,
  normalizeEmail,
} from '@community-marketplace/validation';

import { EmailIdentityService } from '../../auth/services/email-identity.service';
import { OtpService } from '../../auth/services/otp.service';
import { PrismaService } from '../../../database/prisma.service';
import { UserAuditService } from './user-audit.service';

@Injectable()
export class UsersEmailService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly otpService: OtpService,
    private readonly emailIdentity: EmailIdentityService,
    private readonly audit: UserAuditService,
  ) {}

  async sendChangeOtp(userId: string, input: unknown) {
    const { email } = emailChangeSendOtpSchema.parse(input);
    const normalized = normalizeEmail(email);
    const user = await this.prisma.user.findUnique({ where: { id: userId } });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (normalizeEmail(user.email) === normalized) {
      throw new BadRequestException('This is already your email address');
    }

    const existing = await this.emailIdentity.findUserByEmail(normalized);
    this.emailIdentity.assertProfileEmailAvailable(normalized, existing, userId);

    const otpResult = await this.otpService.sendOtp({
      channel: 'email',
      email: normalized,
      purpose: 'email_change',
    });

    await this.audit.record('email_change_otp_sent', userId, userId, {
      email: normalized,
    });

    return {
      message: otpResult.message,
      ...(otpResult.devCode ? { devCode: otpResult.devCode } : {}),
    };
  }

  async confirmChange(userId: string, input: unknown) {
    const { email, code } = emailChangeVerifySchema.parse(input);
    const normalized = normalizeEmail(email);
    const user = await this.prisma.user.findUnique({ where: { id: userId } });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (normalizeEmail(user.email) === normalized) {
      throw new BadRequestException('This is already your email address');
    }

    const existing = await this.emailIdentity.findUserByEmail(normalized);
    this.emailIdentity.assertProfileEmailAvailable(normalized, existing, userId);

    await this.otpService.verifyOtp({
      channel: 'email',
      email: normalized,
      purpose: 'email_change',
      code,
    });

    const now = new Date();
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        email: normalized,
        emailVerified: true,
        emailVerifiedAt: now,
      },
    });

    await this.audit.record('email_changed', userId, userId, { email: normalized });

    return {
      message: 'Email address updated successfully.',
      email: normalized,
    };
  }
}
