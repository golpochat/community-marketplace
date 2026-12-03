import { Injectable } from '@nestjs/common';

import type { OtpPurpose } from '@community-marketplace/types';

import { EmailService } from '../../../email/email.service';
import { LoggerLib } from '../../../libs/logger.lib';
import { PlatformGovernanceService } from '../../platform/platform-governance.service';
import { buildOtpEmailContent } from '../templates/otp-email.template';

export interface OtpEmailInput {
  email: string;
  code: string;
  purpose: OtpPurpose;
}

@Injectable()
export class OtpEmailService {
  constructor(
    private readonly email: EmailService,
    private readonly governance: PlatformGovernanceService,
    private readonly logger: LoggerLib,
  ) {}

  async sendOtpEmail(input: OtpEmailInput) {
    const supportEmail = await this.governance.getSupportEmail();
    const { subject, html, text } = buildOtpEmailContent({
      email: input.email,
      code: input.code,
      purpose: input.purpose,
      supportEmail,
      webAppUrl: process.env.WEB_APP_URL,
    });

    const result = await this.email.send(
      {
        to: input.email,
        subject,
        html,
        text,
      },
      'OtpEmailService',
    );

    if (!result.sent || result.mode === 'stub') {
      this.logger.log(
        'OtpEmailService',
        `OTP email for ${input.email} (${result.mode} — not delivered live)`,
      );
    }

    return {
      sent: result.sent && result.mode === 'live',
      mode: result.mode,
      provider: result.provider,
    };
  }
}
