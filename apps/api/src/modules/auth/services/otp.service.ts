import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { OtpChannel, OtpPurpose } from '@prisma/client';

import type {
  OtpChannel as OtpChannelType,
  OtpPurpose as OtpPurposeType,
  OtpSentResponse,
} from '@community-marketplace/types';
import { sendOtpSchema, verifyOtpSchema } from '@community-marketplace/validation';

import { LoggerLib } from '../../../libs/logger.lib';
import { PrismaService } from '../../../database/prisma.service';
import { isOtpPilotMode } from '../utils/otp-pilot-mode';
import { generateOtpCode, hashToken } from '../utils/token-hash';
import { OtpEmailService } from './otp-email.service';
import { SendmodeSmsService } from './sendmode-sms.service';

const OTP_TTL_MS = 10 * 60 * 1000;
const MAX_SENDS_PER_WINDOW = 5;
const SEND_WINDOW_MS = 10 * 60 * 1000;

@Injectable()
export class OtpService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly logger: LoggerLib,
    private readonly otpEmail: OtpEmailService,
    private readonly sendmodeSms: SendmodeSmsService,
  ) {}

  async sendOtp(
    input: unknown,
    context?: { ipAddress?: string; deviceFingerprint?: string },
  ): Promise<OtpSentResponse> {
    const dto = sendOtpSchema.parse(input);
    const recipient = dto.channel === 'email' ? dto.email! : dto.phone!;
    const purpose = dto.purpose as OtpPurpose;

    await this.assertSendRateLimit(dto.channel as OtpChannel, recipient, purpose);

    const code = generateOtpCode();
    const expiresAt = new Date(Date.now() + OTP_TTL_MS);

    await this.prisma.authOtp.create({
      data: {
        channel: dto.channel as OtpChannel,
        recipient,
        codeHash: hashToken(code),
        purpose,
        expiresAt,
      },
    });

    if (dto.channel === 'email') {
      return this.deliverEmailOtp({
        email: recipient,
        code,
        purpose: dto.purpose as OtpPurposeType,
        ipAddress: context?.ipAddress,
      });
    }

    return this.deliverPhoneOtp({
      phone: recipient,
      code,
      purpose: dto.purpose as OtpPurposeType,
      ipAddress: context?.ipAddress,
    });
  }

  async verifyOtp(input: unknown, _context?: { ipAddress?: string; deviceFingerprint?: string }) {
    const dto = verifyOtpSchema.parse(input);
    const recipient = dto.channel === 'email' ? dto.email! : dto.phone!;
    const purpose = dto.purpose as OtpPurpose;

    const otp = await this.prisma.authOtp.findFirst({
      where: {
        channel: dto.channel as OtpChannel,
        recipient,
        purpose,
        consumedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!otp) {
      throw new BadRequestException('Invalid or expired OTP');
    }

    if (otp.attempts >= otp.maxAttempts) {
      throw new HttpException('Too many invalid OTP attempts', HttpStatus.TOO_MANY_REQUESTS);
    }

    if (otp.codeHash !== hashToken(dto.code)) {
      await this.prisma.authOtp.update({
        where: { id: otp.id },
        data: { attempts: { increment: 1 } },
      });
      throw new BadRequestException('Invalid OTP code');
    }

    await this.prisma.authOtp.update({
      where: { id: otp.id },
      data: { consumedAt: new Date() },
    });

    return {
      channel: dto.channel as OtpChannelType,
      recipient,
      purpose: dto.purpose as OtpPurposeType,
    };
  }

  private async deliverEmailOtp(input: {
    email: string;
    code: string;
    purpose: OtpPurposeType;
    ipAddress?: string;
  }): Promise<OtpSentResponse> {
    const delivery = await this.otpEmail.sendOtpEmail({
      email: input.email,
      code: input.code,
      purpose: input.purpose,
    });

    const response: OtpSentResponse = {
      channel: 'email',
      recipient: input.email,
      purpose: input.purpose,
      expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
      message: 'OTP sent to your email',
    };

    if (delivery.sent) {
      this.logger.log(
        'OtpService',
        `OTP emailed to ${input.email} [ip=${input.ipAddress ?? 'unknown'}]`,
      );
      return response;
    }

    // Non-production / stub: keep local flows working without Brevo.
    if (process.env.NODE_ENV !== 'production') {
      this.logger.log(
        'OtpService',
        `OTP email stub for ${input.email} (dev code: ${input.code}) [ip=${input.ipAddress ?? 'unknown'}]`,
      );
      response.message = 'Verification code ready (email not delivered — development stub)';
      response.devCode = input.code;
      return response;
    }

    throw new ServiceUnavailableException(
      'Unable to send verification email. Please try again in a moment.',
    );
  }

  private async deliverPhoneOtp(input: {
    phone: string;
    code: string;
    purpose: OtpPurposeType;
    ipAddress?: string;
  }): Promise<OtpSentResponse> {
    const response: OtpSentResponse = {
      channel: 'phone',
      recipient: input.phone,
      purpose: input.purpose,
      expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
      message: 'OTP sent to your phone',
    };

    if (isOtpPilotMode()) {
      this.logger.log(
        'OtpService',
        `OTP sent to phone ${input.phone} (dev code: ${input.code}) [ip=${input.ipAddress ?? 'unknown'}]`,
      );
      response.message = 'Verification code ready (pilot mode — no phone message sent)';
      response.devCode = input.code;
      return response;
    }

    await this.sendmodeSms.sendOtpSms({ phone: input.phone, code: input.code });
    this.logger.log(
      'OtpService',
      `OTP SMS sent to phone ${input.phone} [ip=${input.ipAddress ?? 'unknown'}]`,
    );
    return response;
  }

  private async assertSendRateLimit(
    channel: OtpChannel,
    recipient: string,
    purpose: OtpPurpose,
  ) {
    const since = new Date(Date.now() - SEND_WINDOW_MS);
    const recentCount = await this.prisma.authOtp.count({
      where: { channel, recipient, purpose, createdAt: { gte: since } },
    });

    if (recentCount >= MAX_SENDS_PER_WINDOW) {
      throw new HttpException('OTP rate limit exceeded. Try again later.', HttpStatus.TOO_MANY_REQUESTS);
    }
  }
}
