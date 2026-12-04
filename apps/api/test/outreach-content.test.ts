import { describe, expect, it } from 'vitest';

import {
  applyOutreachMerge,
  buildOutreachEmailDocument,
} from '../src/modules/outreach/outreach-content';

describe('outreach-content', () => {
  it('applies merge tokens with fallbacks', () => {
    const result = applyOutreachMerge('Hi {{firstName}} at {{businessName}} ({{email}})', {
      email: 'a@b.ie',
    });
    expect(result).toBe('Hi there at your business (a@b.ie)');
  });

  it('builds branded document with STOP footer', () => {
    const doc = buildOutreachEmailDocument({
      subject: 'Hello',
      bodyHtml: '<p>Hi there</p>',
      bodyText: 'Hi there',
      supportEmail: 'support@sellnearby.ie',
      webAppUrl: 'https://sellnearby.ie',
    });
    expect(doc.subject).toBe('Hello');
    expect(doc.html).toContain('Start selling on SellNearby');
    expect(doc.html).toContain('support@sellnearby.ie');
    expect(doc.text).toContain('Reply STOP');
    expect(doc.html).toContain('/auth/register');
  });
});
