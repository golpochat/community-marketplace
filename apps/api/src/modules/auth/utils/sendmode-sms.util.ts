import { normalizeIrishPhoneToE164 } from '@community-marketplace/validation';

const SENDMODE_SEND_URL = 'https://rest.sendmode.com/v2/send';

export function toSendmodeRecipient(phone: string): string | null {
  const e164 = normalizeIrishPhoneToE164(phone);
  if (!e164) return null;
  return `0${e164.slice(4)}`;
}

export function buildOtpSmsText(code: string): string {
  return `Your SellNearby verification code is ${code}. It expires in 10 minutes.`;
}

export function buildSendmodeOtpPayload(input: {
  phone: string;
  code: string;
  senderId: string;
}): { messagetext: string; senderid: string; recipients: string[] } | null {
  const recipient = toSendmodeRecipient(input.phone);
  if (!recipient) return null;
  return {
    messagetext: buildOtpSmsText(input.code),
    senderid: input.senderId,
    recipients: [recipient],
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
  parsed: { status?: string; statusCode?: number } | null;
}): boolean {
  if (!input.ok || !input.parsed) return false;
  return input.parsed.status === 'OK' || input.parsed.statusCode === 0;
}
