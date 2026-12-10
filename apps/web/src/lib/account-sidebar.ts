import type { AccountSellingPhase } from '@community-marketplace/types';
import { ACCOUNT_SIDEBAR, type SidebarNavItem } from '@community-marketplace/ui-dashboard';

import { WEB_APP_ROUTES } from '@/lib/rbac-routes';
import { SELLER_ROUTES } from '@/lib/seller-routes';

const SELLING_SECTION: SidebarNavItem = {
  id: 'section-selling',
  label: 'Selling',
  sectionHeader: true,
};

const STOREFRONT_NAV_ITEM: SidebarNavItem = {
  id: 'storefront',
  label: 'Storefront',
  href: SELLER_ROUTES.storefront,
  icon: 'eye',
};

/** Sellers in setup/active/suspended see Selling before Shopping on account surfaces. */
export function prefersSellingHubFirst(phase: AccountSellingPhase): boolean {
  return (
    phase === 'setup_in_progress' ||
    phase === 'active_seller' ||
    phase === 'suspended'
  );
}

function sellingNavItems(phase: AccountSellingPhase): SidebarNavItem[] {
  switch (phase) {
    case 'buyer_only':
      return [
        SELLING_SECTION,
        {
          id: 'start-selling',
          label: 'Start selling',
          href: WEB_APP_ROUTES.accountSelling,
          icon: 'plus',
        },
      ];
    case 'setup_in_progress':
      return [
        SELLING_SECTION,
        {
          id: 'seller-setup',
          label: 'Continue setup',
          href: WEB_APP_ROUTES.accountSelling,
          icon: 'hammer',
        },
      ];
    case 'suspended':
      return [
        SELLING_SECTION,
        {
          id: 'seller-setup',
          label: 'Seller account',
          href: WEB_APP_ROUTES.accountSelling,
          icon: 'ban',
        },
      ];
    case 'active_seller':
      return [
        SELLING_SECTION,
        {
          id: 'my-listings',
          label: 'My listings',
          href: WEB_APP_ROUTES.accountListings,
          icon: 'tag',
        },
        {
          id: 'create-listing',
          label: 'Create listing',
          href: WEB_APP_ROUTES.accountListingsCreate,
          icon: 'plus',
        },
        STOREFRONT_NAV_ITEM,
        {
          id: 'marketing',
          label: 'Marketing Hub',
          href: WEB_APP_ROUTES.accountMarketing,
          icon: 'flag',
        },
        {
          id: 'earnings',
          label: 'Earnings',
          href: WEB_APP_ROUTES.accountEarnings,
          icon: 'wallet',
        },
      ];
  }
}

/**
 * Account sidebar ordered by selling phase:
 * buyers keep Shopping first; setup/active/suspended sellers get Selling after Account home.
 */
export function buildAccountSidebarItems(
  phase: AccountSellingPhase,
  options?: { loading?: boolean },
): SidebarNavItem[] {
  const messagesIndex = ACCOUNT_SIDEBAR.findIndex((item) => item.id === 'messages');
  const splitAt = messagesIndex === -1 ? ACCOUNT_SIDEBAR.length : messagesIndex;
  const shopping = ACCOUNT_SIDEBAR.slice(0, splitAt);
  const tail = ACCOUNT_SIDEBAR.slice(splitAt);

  // Avoid flashing "Start selling" / selling-first before onboarding status loads.
  if (options?.loading) {
    return [...shopping, ...tail];
  }

  const selling = sellingNavItems(phase);
  if (!prefersSellingHubFirst(phase)) {
    return [...shopping, ...selling, ...tail];
  }

  const home = shopping[0];
  const shoppingRest = shopping.slice(1);
  return home
    ? [home, ...selling, ...shoppingRest, ...tail]
    : [...selling, ...shoppingRest, ...tail];
}
