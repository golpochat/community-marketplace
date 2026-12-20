import { afterEach, describe, expect, it } from 'vitest';

import { isOtpPilotMode } from '../src/modules/auth/utils/otp-pilot-mode';
import {
  buildOtpSmsText,
  buildSendmodeOtpPayload,
  isSendmodeAccepted,
  toSendmodeMobileNumber,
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
  it('converts Irish E.164 and national numbers to Sendmode mobile numbers', () => {
    expect(toSendmodeMobileNumber('+353871234567')).toBe('+353871234567');
    expect(toSendmodeMobileNumber('087 123 4567')).toBe('+353871234567');
    expect(toSendmodeMobileNumber('12345')).toBeNull();
  });

  it('builds the Sendmode v3 OTP payload from a stored E.164 phone', () => {
    expect(
      buildSendmodeOtpPayload({
        phone: '+353851112233',
        code: '123456',
        senderId: 'SellNearby',
      }),
    ).toEqual({
      sender_id: 'SellNearby',
      message: buildOtpSmsText('123456'),
      mobile_number: '+353851112233',
    });
  });

  it('accepts only successful Sendmode v3 responses', () => {
    expect(isSendmodeAccepted({ ok: true, parsed: { is_successful: true } })).toBe(true);
    expect(isSendmodeAccepted({ ok: true, parsed: { is_successful: false } })).toBe(false);
    expect(isSendmodeAccepted({ ok: false, parsed: { is_successful: true } })).toBe(false);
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
