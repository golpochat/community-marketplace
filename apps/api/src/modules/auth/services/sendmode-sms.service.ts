import { Injectable, ServiceUnavailableException } from '@nestjs/common';

import { LoggerLib } from '../../../libs/logger.lib';
import {
  buildSendmodeOtpPayload,
  getSendmodeConfig,
  isSendmodeAccepted,
  isSendmodeConfigured,
  toSendmodeRecipient,
} from '../utils/sendmode-sms.util';

interface SendmodeSendResponse {
  status?: string;
  statusCode?: number;
}

@Injectable()
export class SendmodeSmsService {
  constructor(private readonly logger: LoggerLib) {}

  isConfigured(): boolean {
    return isSendmodeConfigured();
  }

  async sendOtpSms(input: { phone: string; code: string }): Promise<void> {
    const { apiKey, senderId, sendUrl } = getSendmodeConfig();
    const recipient = toSendmodeRecipient(input.phone);
    const payload = buildSendmodeOtpPayload({
      phone: input.phone,
      code: input.code,
      senderId,
    });

    if (!apiKey || !recipient || !payload) {
      this.logger.error(
        'SendmodeSmsService',
        `Sendmode SMS is not ready for ${recipient ?? 'invalid recipient'}`,
      );
      throw new ServiceUnavailableException(
        'Unable to send verification SMS. Please try again in a moment.',
      );
    }

    let response: Response;
    try {
      response = await fetch(sendUrl, {
        method: 'POST',
        headers: {
          Authorization: apiKey,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({ message: JSON.stringify(payload) }),
      });
    } catch (error) {
      this.logger.error(
        'SendmodeSmsService',
        `Sendmode request failed for ${recipient}`,
        error instanceof Error ? error.stack : undefined,
      );
      throw new ServiceUnavailableException(
        'Unable to send verification SMS. Please try again in a moment.',
      );
    }

    const raw = await response.text();
    let parsed: SendmodeSendResponse | null = null;
    try {
      parsed = JSON.parse(raw) as SendmodeSendResponse;
    } catch {
      parsed = null;
    }

    if (!isSendmodeAccepted({ ok: response.ok, parsed })) {
      this.logger.error(
        'SendmodeSmsService',
        `Sendmode rejected SMS for ${recipient} (HTTP ${response.status})`,
      );
      throw new ServiceUnavailableException(
        'Unable to send verification SMS. Please try again in a moment.',
      );
    }

    this.logger.log('SendmodeSmsService', `OTP SMS accepted for ${recipient}`);
  }
}
