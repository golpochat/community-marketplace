import { BRAND_COLORS, emailFontStack, escapeHtml } from './brand';

export interface EmailLayoutInput {
  subject: string;
  preheader: string;
  headerTitle: string;
  headerSubtitle: string;
  bodyHtml: string;
  footerHtml: string;
}

/** Paragraph text for the dark footer band. */
export function emailFooterTextStyle(margin = '0 0 12px'): string {
  const c = BRAND_COLORS;
  return `margin:${margin};font-size:13px;line-height:1.5;color:${c.textOnDarkMuted};`;
}

/** Muted copyright line for the dark footer band. */
export function emailFooterCopyrightStyle(): string {
  const c = BRAND_COLORS;
  return `margin:0;font-size:12px;line-height:1.5;color:${c.textOnDarkMuted};opacity:0.92;`;
}

/** Link style for the dark footer band. */
export function emailFooterLinkStyle(): string {
  const c = BRAND_COLORS;
  return `color:${c.linkOnDark};text-decoration:none;font-weight:500;`;
}

/** Light callout panel for security notices inside the email body. */
export function buildEmailInfoCallout(title: string, bodyHtml: string): string {
  const c = BRAND_COLORS;

  return `<table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin:0 0 24px;">
      <tr>
        <td style="padding:16px;background-color:${c.surfaceCallout};border-radius:8px;border:1px solid ${c.borderCallout};">
          <p style="margin:0 0 8px;font-size:13px;font-weight:600;color:${c.textPrimary};">${escapeHtml(title)}</p>
          <p style="margin:0;font-size:13px;line-height:1.5;color:${c.textMuted};">${bodyHtml}</p>
        </td>
      </tr>
    </table>`;
}

export function buildBrandedEmailHtml(input: EmailLayoutInput): string {
  const font = emailFontStack();
  const c = BRAND_COLORS;

  return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="light" />
  <title>${escapeHtml(input.subject)}</title>
  <style>
    @media only screen and (max-width: 620px) {
      .email-container { width: 100% !important; }
      .email-body-cell { padding: 28px 24px !important; }
      .email-header-cell { padding: 28px 24px !important; }
      .email-footer-cell { padding: 20px 24px !important; }
      .cta-button { display: block !important; width: 100% !important; box-sizing: border-box !important; text-align: center !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;width:100%;background-color:${c.surfacePage};">
  <div style="display:none;max-height:0;overflow:hidden;font-size:1px;line-height:1px;color:${c.surfacePage};">
    ${escapeHtml(input.preheader)}
  </div>
  <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color:${c.surfacePage};">
    <tr>
      <td align="center" style="padding:40px 16px;">
        <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="600" class="email-container" style="width:600px;max-width:600px;background-color:${c.surfaceCard};border-radius:12px;overflow:hidden;border:1px solid ${c.borderSubtle};">
          <tr>
            <td class="email-header-cell" align="center" style="padding:32px 40px;background:linear-gradient(135deg, ${c.primary} 0%, ${c.primaryDark} 100%);">
              <p style="margin:0;font-family:${font};font-size:26px;font-weight:700;line-height:1.2;color:${c.white};letter-spacing:-0.02em;">
                ${escapeHtml(input.headerTitle)}
              </p>
              <p style="margin:8px 0 0;font-family:${font};font-size:14px;line-height:1.4;color:rgba(255,255,255,0.92);">
                ${escapeHtml(input.headerSubtitle)}
              </p>
            </td>
          </tr>
          <tr>
            <td class="email-body-cell" style="padding:40px;font-family:${font};">
              ${input.bodyHtml}
            </td>
          </tr>
          <tr>
            <td class="email-footer-cell" style="padding:24px 40px;background-color:${c.surfaceFooter};border-top:1px solid ${c.borderOnDark};font-family:${font};color:${c.textOnDarkMuted};">
              ${input.footerHtml}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function buildEmailCtaButton(label: string, href: string): string {
  const c = BRAND_COLORS;
  const font = emailFontStack();
  const safeHref = escapeHtml(href);
  const safeLabel = escapeHtml(label);

  return `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 28px;">
    <tr>
      <td align="center" style="border-radius:8px;background-color:${c.primary};">
        <a href="${safeHref}" target="_blank" class="cta-button" style="display:inline-block;padding:14px 32px;font-family:${font};font-size:16px;font-weight:600;line-height:1.2;color:${c.white};text-decoration:none;border-radius:8px;background-color:${c.primary};">
          ${safeLabel}
        </a>
      </td>
    </tr>
  </table>`;
}

export interface NotificationEmailInput {
  title: string;
  message: string;
  /** Absolute or site-relative path (e.g. `/account/verification`). */
  actionUrl?: string;
  ctaLabel?: string;
  webAppUrl?: string;
  supportEmail?: string;
  appName?: string;
}

function resolveAbsoluteActionUrl(actionUrl: string, webAppUrl: string): string {
  const trimmed = actionUrl.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const base = webAppUrl.replace(/\/$/, '');
  const path = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `${base}${path}`;
}

function defaultNotificationCtaLabel(title: string): string {
  const lower = title.toLowerCase();
  if (lower.includes('verification') || lower.includes('verify')) {
    return 'Complete verification';
  }
  if (lower.includes('message')) return 'Open messages';
  if (lower.includes('refund') || lower.includes('purchase') || lower.includes('payment')) {
    return 'View account';
  }
  if (lower.includes('listing')) return 'View listing';
  return 'Open SellNearby';
}

/** Shared branded HTML for notification-channel emails (verification, refunds, etc.). */
export function buildNotificationEmailHtml(input: NotificationEmailInput): {
  html: string;
  text: string;
} {
  const c = BRAND_COLORS;
  const appName = input.appName?.trim() || 'SellNearby';
  const supportEmail = input.supportEmail?.trim() || 'support@sellnearby.ie';
  const webAppUrl = (input.webAppUrl ?? 'https://sellnearby.ie').replace(/\/$/, '');
  const year = new Date().getFullYear();
  const title = input.title.trim() || appName;
  const message = input.message.trim();
  const absoluteAction = input.actionUrl
    ? resolveAbsoluteActionUrl(input.actionUrl, webAppUrl)
    : undefined;
  const ctaLabel = input.ctaLabel?.trim() || defaultNotificationCtaLabel(title);

  const textLines = [title, '', message];
  if (absoluteAction) {
    textLines.push('', ctaLabel, absoluteAction);
  }
  textLines.push('', `Need help? ${supportEmail}`, '', appName, webAppUrl);
  const text = textLines.join('\n');

  const bodyHtml = `
    <h1 style="margin:0 0 16px;font-size:22px;font-weight:700;line-height:1.3;color:${c.textPrimary};">${escapeHtml(title)}</h1>
    <p style="margin:0 0 28px;font-size:16px;line-height:1.6;color:${c.textMuted};white-space:pre-wrap;">${escapeHtml(message)}</p>
    ${absoluteAction ? buildEmailCtaButton(ctaLabel, absoluteAction) : ''}
    ${
      absoluteAction
        ? `<p style="margin:0 0 8px;font-size:13px;line-height:1.5;color:${c.textMuted};">If the button doesn't work, copy this link:</p>
    <p style="margin:0;font-size:13px;line-height:1.5;word-break:break-all;">
      <a href="${escapeHtml(absoluteAction)}" target="_blank" style="color:${c.primary};text-decoration:underline;">${escapeHtml(absoluteAction)}</a>
    </p>`
        : ''
    }`;

  const footerHtml = `
    <p style="${emailFooterTextStyle()}">
      This message was sent by ${escapeHtml(appName)}.
    </p>
    <p style="${emailFooterTextStyle()}">
      Questions? <a href="mailto:${escapeHtml(supportEmail)}" style="${emailFooterLinkStyle()}">${escapeHtml(supportEmail)}</a>
    </p>
    <p style="${emailFooterCopyrightStyle()}">&copy; ${year} ${escapeHtml(appName)}. All rights reserved.</p>`;

  const html = buildBrandedEmailHtml({
    subject: title,
    preheader: message.slice(0, 140) || title,
    headerTitle: appName,
    headerSubtitle: 'Your local community marketplace',
    bodyHtml,
    footerHtml,
  });

  return { html, text };
}
