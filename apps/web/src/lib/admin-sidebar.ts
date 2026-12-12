'use client';

import {
  PERMISSIONS,
  type AdminQueueCounts,
  type PermissionCode,
  type RbacRole,
  type RoleCodeValue,
} from '@community-marketplace/types';
import {
  ADMIN_SIDEBAR,
  SUPER_ADMIN_SIDEBAR,
  type SidebarNavItem,
} from '@community-marketplace/ui-dashboard';

import { hasPermission } from '@/lib/permissions';

const PARENT_QUEUE_CHILD_IDS: Record<string, Array<keyof AdminQueueCounts>> = {
  'seller-verification': ['sv-pending'],
  listings: [
    'listings-moderation',
    'listings-title-reviews',
    'listings-price-reviews',
    'listings-delivery-reviews',
  ],
  'trust-safety': ['trust-reports', 'trust-message-reports', 'trust-disputes'],
  finance: ['finance-payments'],
  /** Super-admin flat nav aliases */
  disputes: ['trust-disputes'],
};

function badgeForId(
  id: string,
  counts: Partial<AdminQueueCounts> | null | undefined,
): number | undefined {
  if (!counts) return undefined;
  const direct = counts[id as keyof AdminQueueCounts];
  if (typeof direct === 'number' && direct > 0) return direct;

  const childKeys = PARENT_QUEUE_CHILD_IDS[id];
  if (!childKeys?.length) return undefined;
  const total = childKeys.reduce((sum, key) => {
    const value = counts[key];
    return sum + (typeof value === 'number' ? value : 0);
  }, 0);
  return total > 0 ? total : undefined;
}

export function filterSidebarItems(
  role: RoleCodeValue,
  permissions: PermissionCode[],
  queueCounts?: Partial<AdminQueueCounts> | null,
): SidebarNavItem[] {
  const items = role === 'SUPER_ADMIN' ? SUPER_ADMIN_SIDEBAR : ADMIN_SIDEBAR;

  return items
    .filter((item) => {
      if (item.sectionHeader) return true;
      if (!item.permission) return true;
      return hasPermission(permissions, role, item.permission);
    })
    .map((item) => {
      if (!item.children?.length) {
        return {
          ...item,
          badge: badgeForId(item.id, queueCounts),
        };
      }
      const children = item.children
        .filter((child) => {
          const required = child.permission ?? item.permission;
          if (!required) return true;
          return hasPermission(permissions, role, required);
        })
        .map((child) => ({
          ...child,
          badge: badgeForId(child.id, queueCounts),
        }));
      const firstChild = children[0];
      const parentBadge =
        badgeForId(item.id, queueCounts) ??
        (children.reduce((sum, child) => sum + (child.badge ?? 0), 0) || undefined);
      return {
        ...item,
        // Keep parent click useful after RBAC trims children.
        href: firstChild?.href ?? item.href,
        children,
        badge: parentBadge && parentBadge > 0 ? parentBadge : undefined,
      };
    })
    .filter((item) => {
      // Hide nested groups that have no visible children after RBAC filtering.
      if (!item.children) return true;
      return item.children.length > 0;
    });
}

export function canReviewSellerVerification(
  role: RbacRole | null | undefined,
  permissions: PermissionCode[],
): boolean {
  return hasPermission(permissions, role, PERMISSIONS.REVIEW_SELLER_VERIFICATION);
}

export function canViewSellerDocuments(
  role: RbacRole | null | undefined,
  permissions: PermissionCode[],
): boolean {
  return hasPermission(permissions, role, PERMISSIONS.VIEW_SELLER_DOCUMENTS);
}

export function canSuspendSeller(
  role: RbacRole | null | undefined,
  permissions: PermissionCode[],
): boolean {
  return hasPermission(permissions, role, PERMISSIONS.SUSPEND_SELLER);
}

export function canReactivateSeller(
  role: RbacRole | null | undefined,
  permissions: PermissionCode[],
): boolean {
  return hasPermission(permissions, role, PERMISSIONS.REACTIVATE_SELLER);
}

export function canForceReverifySeller(
  role: RbacRole | null | undefined,
  permissions: PermissionCode[],
): boolean {
  return hasPermission(permissions, role, PERMISSIONS.FORCE_REVERIFY_SELLER);
}

export function canManageSellerLimits(
  role: RbacRole | null | undefined,
  permissions: PermissionCode[],
): boolean {
  return hasPermission(permissions, role, PERMISSIONS.MANAGE_SELLER_LIMITS);
}
