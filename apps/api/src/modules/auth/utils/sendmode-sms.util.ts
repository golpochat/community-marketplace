import { normalizeIrishPhoneToE164 } from '@community-marketplace/validation';

const SENDMODE_SEND_URL = 'https://sms-rest.sendmode.dev/3.0/send';

export function toSendmodeMobileNumber(phone: string): string | null {
  return normalizeIrishPhoneToE164(phone);
}

export function buildOtpSmsText(code: string): string {
  return `Your SellNearby verification code is ${code}. It expires in 10 minutes.`;
}

export function buildSendmodeOtpPayload(input: {
  phone: string;
  code: string;
  senderId: string;
}): { sender_id: string; message: string; mobile_number: string } | null {
  const mobileNumber = toSendmodeMobileNumber(input.phone);
  if (!mobileNumber) return null;
  return {
    sender_id: input.senderId,
    message: buildOtpSmsText(input.code),
    mobile_number: mobileNumber,
  };
}

export function getSendmodeConfig() {
  const apiKey = process.env.SENDMODE_API_KEY?.trim() ?? '';
  const senderId = process.env.SENDMODE_SENDER_ID?.trim() || 'SellNearby';
  return { apiKey, senderId, sendUrl: SENDMODE_SEND_URL };
}

export function isSendmodeConfigured(): boolean {
  return Boolean(getSendmodeConfig().apiKey);
}

export function isSendmodeAccepted(input: {
  ok: boolean;
  parsed: { is_successful?: boolean } | null;
}): boolean {
  return input.ok && input.parsed?.is_successful === true;
}
