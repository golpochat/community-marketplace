import { afterEach, describe, expect, it } from 'vitest';

import { isOtpPilotMode } from '../src/modules/auth/utils/otp-pilot-mode';
import {
  buildOtpSmsText,
  buildSendmodeOtpPayload,
  isSendmodeAccepted,
  toSendmodeRecipient,
} from '../src/modules/auth/utils/sendmode-sms.util';

const originalPilotMode = process.env.OTP_PILOT_MODE;
const originalNodeEnv = process.env.NODE_ENV;

afterEach(() => {
  if (originalPilotMode === undefined) {
    delete process.env.OTP_PILOT_MODE;
  } else {
    process.env.OTP_PILOT_MODE = originalPilotMode;
  }

  if (originalNodeEnv === undefined) {
    delete process.env.NODE_ENV;
  } else {
    process.env.NODE_ENV = originalNodeEnv;
  }
});

describe('Sendmode OTP helpers', () => {
  it('converts Irish E.164 and national numbers to Sendmode recipients', () => {
    expect(toSendmodeRecipient('+353871234567')).toBe('0871234567');
    expect(toSendmodeRecipient('087 123 4567')).toBe('0871234567');
    expect(toSendmodeRecipient('12345')).toBeNull();
  });

  it('builds the Sendmode OTP payload from a stored E.164 phone', () => {
    expect(
      buildSendmodeOtpPayload({
        phone: '+353851112233',
        code: '123456',
        senderId: 'SellNearby',
      }),
    ).toEqual({
      messagetext: buildOtpSmsText('123456'),
      senderid: 'SellNearby',
      recipients: ['0851112233'],
    });
  });

  it('accepts only successful Sendmode responses', () => {
    expect(isSendmodeAccepted({ ok: true, parsed: { status: 'OK', statusCode: 0 } })).toBe(true);
    expect(isSendmodeAccepted({ ok: true, parsed: { status: 'FAILED' } })).toBe(false);
    expect(isSendmodeAccepted({ ok: false, parsed: { status: 'OK' } })).toBe(false);
    expect(isSendmodeAccepted({ ok: true, parsed: null })).toBe(false);
  });
});

describe('OTP pilot mode flag', () => {
  it('honors an explicit false flag in development', () => {
    process.env.NODE_ENV = 'development';
    process.env.OTP_PILOT_MODE = 'false';
    expect(isOtpPilotMode()).toBe(false);
  });

  it('keeps development in pilot mode unless the flag is explicitly false', () => {
    process.env.NODE_ENV = 'development';
    delete process.env.OTP_PILOT_MODE;
    expect(isOtpPilotMode()).toBe(true);
  });
});
