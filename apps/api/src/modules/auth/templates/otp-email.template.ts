import {
  APP_SHORT_NAME,
  BRAND_COLORS,
  buildBrandedEmailHtml,
  buildEmailInfoCallout,
  emailFooterCopyrightStyle,
  emailFooterLinkStyle,
  emailFooterTextStyle,
  escapeHtml,
} from '@community-marketplace/config';
import type { OtpPurpose } from '@community-marketplace/types';

const OTP_EXPIRY_MINUTES = 10;
const c = BRAND_COLORS;

export interface OtpEmailTemplateInput {
  email: string;
  code: string;
  purpose: OtpPurpose;
  supportEmail?: string;
  webAppUrl?: string;
}

export interface OtpEmailContent {
  subject: string;
  preheader: string;
  html: string;
  text: string;
}

function purposeCopy(purpose: OtpPurpose): { headline: string; intro: string; subjectAction: string } {
  switch (purpose) {
    case 'email_change':
      return {
        headline: 'Confirm your new email',
        intro: 'Use this code to finish changing the login email on your account.',
        subjectAction: 'Confirm your new email',
      };
    case 'login':
      return {
        headline: 'Your login code',
        intro: 'Use this code to sign in to your account.',
        subjectAction: 'Your login code',
      };
    case 'register':
      return {
        headline: 'Your verification code',
        intro: 'Use this code to continue creating your account.',
        subjectAction: 'Your verification code',
      };
    case 'password_reset':
      return {
        headline: 'Password reset code',
        intro: 'Use this code to reset the password on your account.',
        subjectAction: 'Your password reset code',
      };
    default:
      return {
        headline: 'Your verification code',
        intro: 'Use this code to verify your email.',
        subjectAction: 'Your verification code',
      };
  }
}

export function buildOtpEmailContent(input: OtpEmailTemplateInput): OtpEmailContent {
  const appName = APP_SHORT_NAME;
  const supportEmail = input.supportEmail?.trim() || 'support@sellnearby.ie';
  const webAppUrl = (input.webAppUrl ?? 'https://sellnearby.ie').replace(/\/$/, '');
  const copy = purposeCopy(input.purpose);
  const safeEmail = escapeHtml(input.email);
  const safeCode = escapeHtml(input.code);
  const spacedCode = input.code.split('').join(' ');
  const year = new Date().getFullYear();

  const subject = `${copy.subjectAction} — ${appName}`;
  const preheader = `Your ${appName} code is ${input.code}. It expires in ${OTP_EXPIRY_MINUTES} minutes.`;

  const text = [
    'Hi there,',
    '',
    copy.intro,
    '',
    `Your verification code: ${input.code}`,
    '',
    `This code expires in ${OTP_EXPIRY_MINUTES} minutes.`,
    '',
    `Email: ${input.email}`,
    '',
    'If you did not request this, you can safely ignore this email.',
    '',
    `Need help? Contact us at ${supportEmail}`,
    '',
    appName,
    webAppUrl,
  ].join('\n');

  const bodyHtml = `
    <p style="margin:0 0 16px;font-size:16px;line-height:1.5;color:${c.textPrimary};">Hi there,</p>
    <h1 style="margin:0 0 16px;font-size:24px;font-weight:700;line-height:1.3;color:${c.textPrimary};">${escapeHtml(copy.headline)}</h1>
    <p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:${c.textMuted};">
      ${escapeHtml(copy.intro)}
    </p>
    <p style="margin:0 0 8px;font-size:14px;line-height:1.5;color:${c.textMuted};">
      For <strong style="color:${c.textPrimary};">${safeEmail}</strong>
    </p>
    <p style="margin:0 0 28px;padding:20px 16px;text-align:center;font-size:32px;font-weight:700;letter-spacing:0.35em;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;color:${c.textPrimary};background:${c.surfaceCallout};border:1px solid ${c.borderCallout};border-radius:12px;">
      ${safeCode}
    </p>
    ${buildEmailInfoCallout(
      'Security notice',
      `This code expires in <strong style="color:${c.textPrimary};">${OTP_EXPIRY_MINUTES} minutes</strong>. Do not share it with anyone. If you did not request this, ignore this email.`,
    )}
    <p style="margin:16px 0 0;font-size:13px;line-height:1.5;color:${c.textMuted};" aria-hidden="true">
      Code for screen readers: ${escapeHtml(spacedCode)}
    </p>`;

  const footerHtml = `
    <p style="${emailFooterTextStyle()}">
      If you didn't request this code, you can safely ignore this email.
    </p>
    <p style="${emailFooterTextStyle()}">
      Questions? <a href="mailto:${escapeHtml(supportEmail)}" style="${emailFooterLinkStyle()}">${escapeHtml(supportEmail)}</a>
    </p>
    <p style="${emailFooterCopyrightStyle()}">&copy; ${year} ${escapeHtml(appName)}. All rights reserved.</p>`;

  const html = buildBrandedEmailHtml({
    subject,
    preheader,
    headerTitle: appName,
    headerSubtitle: 'Your local community marketplace',
    bodyHtml,
    footerHtml,
  });

  return { subject, preheader, html, text };
}
