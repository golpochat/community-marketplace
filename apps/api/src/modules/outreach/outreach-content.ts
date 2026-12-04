import {
  BRAND_COLORS,
  buildBrandedEmailHtml,
  buildEmailCtaButton,
  emailFooterCopyrightStyle,
  emailFooterLinkStyle,
  emailFooterTextStyle,
  escapeHtml,
} from '@community-marketplace/config';

export const OUTREACH_MERGE_TOKENS = ['firstName', 'businessName', 'email'] as const;

export type OutreachMergeValues = {
  firstName?: string | null;
  businessName?: string | null;
  email: string;
};

export function applyOutreachMerge(template: string, values: OutreachMergeValues): string {
  const firstName = values.firstName?.trim() || 'there';
  const businessName = values.businessName?.trim() || 'your business';
  const email = values.email.trim();

  return template
    .replaceAll('{{firstName}}', firstName)
    .replaceAll('{{businessName}}', businessName)
    .replaceAll('{{email}}', email);
}

export function buildOutreachEmailDocument(input: {
  subject: string;
  bodyHtml: string;
  bodyText: string;
  supportEmail: string;
  webAppUrl?: string;
  appName?: string;
}): { subject: string; html: string; text: string } {
  const c = BRAND_COLORS;
  const appName = input.appName?.trim() || 'SellNearby';
  const supportEmail = resolveOutreachSupportEmail(input.supportEmail);
  const webAppUrl = (input.webAppUrl ?? 'https://sellnearby.ie').replace(/\/$/, '');
  const signupUrl = `${webAppUrl}/auth/register`;
  const year = new Date().getFullYear();
  const subject = input.subject.trim();

  const bodyHtml = `
    <div style="font-size:16px;line-height:1.65;color:${c.textMuted};">
      ${input.bodyHtml}
    </div>
    <div style="margin:28px 0 8px;">
      ${buildEmailCtaButton('Start selling on SellNearby', signupUrl)}
    </div>
    <p style="margin:16px 0 0;font-size:13px;line-height:1.5;color:${c.textMuted};">
      If the button doesn't work, copy this link:<br />
      <a href="${escapeHtml(signupUrl)}" target="_blank" style="color:${c.primary};text-decoration:underline;">${escapeHtml(signupUrl)}</a>
    </p>`;

  const footerHtml = `
    <p style="${emailFooterTextStyle()}">
      Questions? Reply to this email or write to
      <a href="mailto:${escapeHtml(supportEmail)}" style="${emailFooterLinkStyle()}">${escapeHtml(supportEmail)}</a>.
    </p>
    <p style="${emailFooterTextStyle()}">
      Not interested? Reply with STOP and we won't email you again.
    </p>
    <p style="${emailFooterCopyrightStyle()}">&copy; ${year} ${escapeHtml(appName)}. All rights reserved.</p>`;

  const html = buildBrandedEmailHtml({
    subject,
    preheader: input.bodyText.replace(/\s+/g, ' ').trim().slice(0, 140) || subject,
    headerTitle: appName,
    headerSubtitle: 'Your local community marketplace',
    bodyHtml,
    footerHtml,
  });

  const text = [
    input.bodyText.trim(),
    '',
    `Start selling: ${signupUrl}`,
    '',
    `Questions? ${supportEmail}`,
    `Not interested? Reply STOP and we won't email you again.`,
    '',
    `${appName} · ${webAppUrl}`,
  ].join('\n');

  return { subject, html, text };
}

/** Prefer a real inbox; never advertise noreply@ as a reply address. */
export function resolveOutreachSupportEmail(raw: string | null | undefined): string {
  const value = raw?.trim() || '';
  if (!value || /^noreply@/i.test(value) || /^no-reply@/i.test(value)) {
    return 'support@sellnearby.ie';
  }
  return value;
}
