import { describe, expect, it } from 'vitest';

import {
  buildAccountSidebarItems,
  prefersSellingHubFirst,
} from './account-sidebar';

describe('account-sidebar hub order', () => {
  it('prefers selling first for setup, active, and suspended sellers', () => {
    expect(prefersSellingHubFirst('buyer_only')).toBe(false);
    expect(prefersSellingHubFirst('setup_in_progress')).toBe(true);
    expect(prefersSellingHubFirst('active_seller')).toBe(true);
    expect(prefersSellingHubFirst('suspended')).toBe(true);
  });

  it('keeps shopping before selling for buyers', () => {
    const ids = buildAccountSidebarItems('buyer_only').map((item) => item.id);
    expect(ids.indexOf('purchases')).toBeLessThan(ids.indexOf('section-selling'));
    expect(ids.indexOf('section-selling')).toBeLessThan(ids.indexOf('messages'));
  });

  it('puts selling after account home for active sellers', () => {
    const ids = buildAccountSidebarItems('active_seller').map((item) => item.id);
    expect(ids[0]).toBe('home');
    expect(ids[1]).toBe('section-selling');
    expect(ids.indexOf('my-listings')).toBeLessThan(ids.indexOf('purchases'));
  });

  it('omits selling while onboarding is loading', () => {
    const ids = buildAccountSidebarItems('active_seller', { loading: true }).map(
      (item) => item.id,
    );
    expect(ids).not.toContain('section-selling');
  });
});
