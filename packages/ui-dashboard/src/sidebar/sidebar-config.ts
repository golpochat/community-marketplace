import type { PermissionCode } from '@community-marketplace/types';

import { PERMISSIONS } from '@community-marketplace/types';

import type { DashboardIconName } from '../ui/Icon';

export interface SidebarNavChildItem {
  id: string;
  label: string;
  href: string;
  permission?: PermissionCode;
  /** Pending queue count; omit or 0 hides the badge. */
  badge?: number;
}

export interface SidebarNavItem {
  id: string;
  label: string;
  href?: string;
  icon?: DashboardIconName;
  exact?: boolean;
  /** Non-interactive group label (e.g. Governance, Platform). */
  sectionHeader?: boolean;
  /** When set, item is shown only if the user has this permission (SUPER_ADMIN bypasses). */
  permission?: PermissionCode;
  children?: SidebarNavChildItem[];
  disabled?: boolean;
  disabledReason?: string;
  /** Pending queue count (or child rollup); omit or 0 hides the badge. */
  badge?: number;
}

export type SidebarLinkItem = SidebarNavItem & {
  href: string;
  icon: DashboardIconName;
};

export function isSidebarLinkItem(item: SidebarNavItem): item is SidebarLinkItem {
  return Boolean(item.href && item.icon && !item.sectionHeader);
}

type AdminRoutePrefix = '/admin' | '/super-admin';

export function getSellerVerificationSidebarChildren(
  routePrefix: AdminRoutePrefix,
): SidebarNavChildItem[] {
  return [
    {
      id: 'sv-pending',
      label: 'Pending Requests',
      href: `${routePrefix}/seller-verification/pending`,
    },
    {
      id: 'sv-under-review',
      label: 'Under Review',
      href: `${routePrefix}/seller-verification/under-review`,
    },
    {
      id: 'sv-approved',
      label: 'Approved',
      href: `${routePrefix}/seller-verification/approved`,
    },
    {
      id: 'sv-rejected',
      label: 'Rejected',
      href: `${routePrefix}/seller-verification/rejected`,
    },
    {
      id: 'sv-suspended',
      label: 'Suspended Sellers',
      href: `${routePrefix}/seller-verification/suspended`,
    },
    {
      id: 'sv-history',
      label: 'Status History',
      href: `${routePrefix}/seller-verification/history`,
    },
  ];
}

export const SELLER_VERIFICATION_SIDEBAR_CHILDREN = getSellerVerificationSidebarChildren('/admin');

export function getListingsSidebarChildren(routePrefix: AdminRoutePrefix): SidebarNavChildItem[] {
  return [
    {
      id: 'listings-catalog',
      label: 'Catalog',
      href: `${routePrefix}/listings`,
      permission: PERMISSIONS.VIEW_LISTINGS,
    },
    {
      id: 'listings-moderation',
      label: 'Listing Moderation',
      href: `${routePrefix}/listing-moderation`,
      permission: PERMISSIONS.APPROVE_LISTING,
    },
    {
      id: 'listings-delivery-reviews',
      label: 'Delivery Reviews',
      href: `${routePrefix}/delivery-reviews`,
      permission: PERMISSIONS.MANAGE_LISTINGS,
    },
    {
      id: 'listings-price-reviews',
      label: 'Price Reviews',
      href: `${routePrefix}/price-reviews`,
      permission: PERMISSIONS.MANAGE_LISTINGS,
    },
    {
      id: 'listings-title-reviews',
      label: 'Title Reviews',
      href: `${routePrefix}/title-reviews`,
      permission: PERMISSIONS.MANAGE_LISTINGS,
    },
    {
      id: 'listings-categories',
      label: 'Categories',
      href: `${routePrefix}/categories`,
      permission: PERMISSIONS.MANAGE_LISTINGS,
    },
  ];
}

export function getTrustSafetySidebarChildren(
  routePrefix: AdminRoutePrefix,
): SidebarNavChildItem[] {
  return [
    {
      id: 'trust-reports',
      label: 'Reports',
      href: `${routePrefix}/moderation`,
      permission: PERMISSIONS.VIEW_REPORTS,
    },
    {
      id: 'trust-message-reports',
      label: 'Message Reports',
      href: `${routePrefix}/message-moderation`,
      permission: PERMISSIONS.MODERATE_MESSAGES,
    },
    {
      id: 'trust-disputes',
      label: 'Disputes',
      href: `${routePrefix}/disputes`,
      permission: PERMISSIONS.VIEW_DISPUTES,
    },
    {
      id: 'trust-fraud',
      label: 'Fraud Detection',
      href: `${routePrefix}/fraud`,
      permission: PERMISSIONS.VIEW_FRAUD,
    },
    {
      id: 'trust-moderation-insights',
      label: 'Moderation insights',
      href: `${routePrefix}/moderation-insights`,
      permission: PERMISSIONS.VIEW_PLATFORM_STATS,
    },
  ];
}

export function getFinanceSidebarChildren(routePrefix: AdminRoutePrefix): SidebarNavChildItem[] {
  return [
    {
      id: 'finance-payments',
      label: 'Payments',
      href: `${routePrefix}/payments`,
      permission: PERMISSIONS.VIEW_PAYMENTS,
    },
    {
      id: 'finance-reports',
      label: 'Financial reports',
      href: `${routePrefix}/finance`,
      permission: PERMISSIONS.MANAGE_PAYMENTS,
    },
  ];
}

export const LISTINGS_SIDEBAR_CHILDREN = getListingsSidebarChildren('/admin');
export const TRUST_SAFETY_SIDEBAR_CHILDREN = getTrustSafetySidebarChildren('/admin');
export const FINANCE_SIDEBAR_CHILDREN = getFinanceSidebarChildren('/admin');

export const SUPER_ADMIN_SIDEBAR: SidebarNavItem[] = [
  { id: 'overview', label: 'Overview', href: '/super-admin/dashboard', icon: 'crown', exact: true },

  { id: 'section-governance', label: 'Governance', sectionHeader: true },
  {
    id: 'platform-settings',
    label: 'Platform settings',
    href: '/super-admin/platform-settings',
    icon: 'settings',
  },
  { id: 'rbac', label: 'Roles & Permissions', href: '/super-admin/rbac', icon: 'user-cog' },
  { id: 'user-management', label: 'User management', href: '/super-admin/user-management', icon: 'users' },
  { id: 'audit-log', label: 'Audit Log', href: '/super-admin/audit-log', icon: 'scroll' },

  { id: 'section-trust', label: 'Trust & escalation', sectionHeader: true },
  {
    id: 'disputes',
    label: 'Disputes',
    href: '/super-admin/disputes',
    icon: 'scale',
    permission: PERMISSIONS.VIEW_DISPUTES,
  },
  {
    id: 'fraud',
    label: 'Fraud Detection',
    href: '/super-admin/fraud',
    icon: 'alert-triangle',
    permission: PERMISSIONS.VIEW_FRAUD,
  },
  {
    id: 'moderation-insights',
    label: 'Moderation insights',
    href: '/super-admin/moderation-insights',
    icon: 'flag',
    permission: PERMISSIONS.VIEW_PLATFORM_STATS,
  },

  { id: 'section-platform', label: 'Platform insight', sectionHeader: true },
  {
    id: 'platform-metrics',
    label: 'Platform metrics',
    href: '/super-admin/platform-metrics',
    icon: 'bar-chart',
    permission: PERMISSIONS.VIEW_PLATFORM_STATS,
  },
  {
    id: 'monetization',
    label: 'Monetization',
    href: '/super-admin/monetization',
    icon: 'tag',
    permission: PERMISSIONS.MANAGE_PAYMENTS,
  },
  {
    id: 'finance',
    label: 'Financial reports',
    href: '/super-admin/finance',
    icon: 'landmark',
    permission: PERMISSIONS.MANAGE_PAYMENTS,
  },
  {
    id: 'search',
    label: 'Search',
    href: '/super-admin/search',
    icon: 'compass',
    permission: PERMISSIONS.MANAGE_SEARCH_INDEX,
  },
  {
    id: 'outreach',
    label: 'Seller Outreach',
    href: '/super-admin/outreach',
    icon: 'mail',
    permission: PERMISSIONS.SEND_SELLER_OUTREACH,
  },
];

export const ADMIN_SIDEBAR: SidebarNavItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    href: '/admin/dashboard',
    icon: 'bar-chart',
    exact: true,
    permission: PERMISSIONS.VIEW_PLATFORM_STATS,
  },
  {
    id: 'users',
    label: 'Users Management',
    href: '/admin/users',
    icon: 'users',
    permission: PERMISSIONS.VIEW_USERS,
  },
  {
    id: 'seller-verification',
    label: 'Seller Verification',
    href: '/admin/seller-verification/pending',
    icon: 'shield-check',
    permission: PERMISSIONS.REVIEW_SELLER_VERIFICATION,
    children: SELLER_VERIFICATION_SIDEBAR_CHILDREN,
  },
  {
    id: 'listings',
    label: 'Listings',
    href: '/admin/listings',
    icon: 'folder',
    children: LISTINGS_SIDEBAR_CHILDREN,
  },
  {
    id: 'trust-safety',
    label: 'Trust & safety',
    href: '/admin/moderation',
    icon: 'shield',
    children: TRUST_SAFETY_SIDEBAR_CHILDREN,
  },
  {
    id: 'finance',
    label: 'Finance',
    href: '/admin/payments',
    icon: 'credit-card',
    children: FINANCE_SIDEBAR_CHILDREN,
  },
  {
    id: 'monetization',
    label: 'Monetization',
    href: '/admin/monetization',
    icon: 'landmark',
    permission: PERMISSIONS.MANAGE_PAYMENTS,
  },
  {
    id: 'search',
    label: 'Search Tools',
    href: '/admin/search',
    icon: 'compass',
    permission: PERMISSIONS.MANAGE_SEARCH_INDEX,
  },
  {
    id: 'notifications',
    label: 'Notifications',
    href: '/admin/notifications',
    icon: 'bell',
    permission: PERMISSIONS.MANAGE_NOTIFICATIONS,
  },
  {
    id: 'outreach',
    label: 'Seller Outreach',
    href: '/admin/outreach',
    icon: 'mail',
    permission: PERMISSIONS.SEND_SELLER_OUTREACH,
  },
];

export const SELLER_SIDEBAR: SidebarNavItem[] = [
  { id: 'home', label: 'Home', href: '/account', icon: 'home', exact: true },
  { id: 'listings', label: 'My Listings', href: '/account/listings', icon: 'tag' },
  { id: 'create', label: 'Create Listing', href: '/account/listings/create', icon: 'plus' },
  { id: 'sales', label: 'Sales', href: '/account/earnings', icon: 'shopping-cart' },
  { id: 'disputes', label: 'Disputes', href: '/account/disputes', icon: 'scale' },
  { id: 'earnings', label: 'Earnings', href: '/account/earnings', icon: 'wallet' },
  { id: 'share-analytics', label: 'Share Analytics', href: '/account/earnings', icon: 'bar-chart' },
  { id: 'chat', label: 'Chat', href: '/account/messages', icon: 'message-circle' },
  { id: 'storefront', label: 'Storefront', href: '/account/storefront', icon: 'eye' },
  { id: 'marketing', label: 'Marketing Hub', href: '/account/marketing', icon: 'flag' },
  { id: 'verification', label: 'Verification', href: '/account/verification', icon: 'medal' },
  { id: 'notifications', label: 'Notifications', href: '/account/notifications', icon: 'bell' },
];

export const BUYER_SIDEBAR: SidebarNavItem[] = [
  { id: 'home', label: 'Home', href: '/account', icon: 'home', exact: true },
  { id: 'listings', label: 'Browse Listings', href: '/listings', icon: 'search' },
  { id: 'favorites', label: 'Favorites', href: '/account/saved', icon: 'heart' },
  { id: 'purchases', label: 'Purchases', href: '/account/purchases', icon: 'package' },
  { id: 'wallet', label: 'SellNearby Credit', href: '/account/wallet', icon: 'wallet' },
  { id: 'disputes', label: 'Disputes', href: '/account/disputes', icon: 'scale' },
  { id: 'chat', label: 'Chat', href: '/account/messages', icon: 'message-circle' },
  { id: 'notifications', label: 'Notifications', href: '/account/notifications', icon: 'bell' },
];

/** Unified marketplace account — buyer-first; seller items are injected per selling phase. */
export const ACCOUNT_SIDEBAR: SidebarNavItem[] = [
  { id: 'home', label: 'Account home', href: '/account', icon: 'home', exact: true },
  { id: 'browse', label: 'Browse listings', href: '/listings', icon: 'search' },
  { id: 'purchases', label: 'Purchases', href: '/account/purchases', icon: 'package' },
  { id: 'saved', label: 'Saved items', href: '/account/saved', icon: 'heart' },
  { id: 'messages', label: 'Messages', href: '/account/messages', icon: 'message-circle' },
  { id: 'disputes', label: 'Disputes', href: '/account/disputes', icon: 'scale' },
  { id: 'notifications', label: 'Notifications', href: '/account/notifications', icon: 'bell' },
  { id: 'settings', label: 'Settings', href: '/account/settings', icon: 'settings' },
];
