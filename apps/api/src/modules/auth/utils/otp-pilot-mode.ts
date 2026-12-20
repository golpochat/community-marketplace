/**
 * True when **SMS** OTP is log-only (dev or explicit pilot flag).
 * Email-channel OTPs always attempt Brevo delivery and ignore this flag.
 * Set `OTP_PILOT_MODE=false` to send live SMS through Sendmode, including locally.
 */
export function isOtpPilotMode(): boolean {
  if (process.env.OTP_PILOT_MODE === 'false') return false;
  if (process.env.OTP_PILOT_MODE === 'true') return true;
  return process.env.NODE_ENV !== 'production';
}
