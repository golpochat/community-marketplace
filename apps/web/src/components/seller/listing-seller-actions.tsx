'use client';

import Link from 'next/link';

import type { Listing, ListingPackageType, ListingStatus } from '@community-marketplace/types';
import { cn, DropdownMenuItem, DropdownMenuPortal } from '@community-marketplace/ui';
import { IconActionButton, type DashboardIconName } from '@community-marketplace/ui-dashboard';

interface ListingSellerActionsProps {
  listing: Listing;
  actionId: string | null;
  onAction: (listingId: string, action: SellerListingAction) => void;
  /** When true, all listing actions are disabled (suspended seller). */
  listingActionsBlocked?: boolean;
  listingActionsBlockedReason?: string;
  /** When true, duplicate is disabled (unverified limit reached). */
  duplicateBlocked?: boolean;
  duplicateBlockedReason?: string;
  /** When false, paid boost actions are hidden. */
  sellerVerified?: boolean;
  boostsEnabled?: boolean;
  featuredEnabled?: boolean;
  /** Phone cards show the icons on two lines. The table uses Edit and More. */
  layout?: 'menu' | 'icons';
}

export type SellerListingAction =
  | 'edit'
  | 'submit'
  | 'cancel-review'
  | 'pause'
  | 'resume'
  | 'sold'
  | 'available'
  | 'end'
  | 'renew'
  | 'upgrade'
  | 'feature'
  | 'duplicate'
  | 'delete';

interface SellerMenuItem {
  key: string;
  label: string;
  onSelect: () => void;
  disabled?: boolean;
  title?: string;
  destructive?: boolean;
}

interface IconAction {
  key: string;
  label: string;
  href?: string;
  onSelect?: () => void;
  disabled?: boolean;
  title?: string;
}

const ACTION_ICONS: Record<string, { icon: DashboardIconName; variant?: 'default' | 'accent' | 'danger' }> = {
  edit: { icon: 'pencil', variant: 'accent' },
  view: { icon: 'eye' },
  submit: { icon: 'send' },
  resubmit: { icon: 'send' },
  cancel: { icon: 'x' },
  upgrade: { icon: 'check' },
  feature: { icon: 'medal' },
  pause: { icon: 'archive' },
  resume: { icon: 'check' },
  sold: { icon: 'circle-check' },
  end: { icon: 'x' },
  renew: { icon: 'check' },
  duplicate: { icon: 'plus' },
  available: { icon: 'check' },
  delete: { icon: 'trash', variant: 'danger' },
};

function iconColumnClass(columns: number): string {
  if (columns <= 1) return 'grid-cols-1';
  if (columns === 2) return 'grid-cols-2';
  if (columns === 3) return 'grid-cols-3';
  return 'grid-cols-4';
}

/** Short visible caption for touch — full phrase stays on aria-label / title. */
function shortActionCaption(label: string): string {
  const known: Record<string, string> = {
    'Edit listing': 'Edit',
    'View listing': 'View',
    Edit: 'Edit',
    View: 'View',
    'Submit for review': 'Submit',
    'Cancel review': 'Cancel',
    'Boost listing': 'Boost',
    'Feature listing': 'Feature',
    'Pause listing': 'Pause',
    'Resume listing': 'Resume',
    'Mark as sold': 'Sold',
    'End listing': 'End',
    'Renew listing': 'Renew',
    'Duplicate listing': 'Copy',
    'Mark as available again': 'Available',
    'Delete listing': 'Delete',
    'Resubmit for review': 'Resubmit',
    'Withdraw listing': 'Withdraw',
  };
  return known[label] ?? label;
}

const rowButtonClass =
  'inline-flex h-11 items-center justify-center rounded-md border px-3 text-sm font-medium';

export function ListingSellerActions({
  listing,
  actionId,
  onAction,
  listingActionsBlocked = false,
  listingActionsBlockedReason,
  duplicateBlocked = false,
  duplicateBlockedReason,
  sellerVerified = true,
  boostsEnabled = true,
  featuredEnabled = true,
  layout = 'menu',
}: ListingSellerActionsProps) {
  const busy = actionId === listing.id;
  const status = listing.status as ListingStatus;

  if (listingActionsBlocked) {
    return (
      <p className="text-xs text-red-600" title={listingActionsBlockedReason}>
        Listing actions unavailable
      </p>
    );
  }

  const select = (action: SellerListingAction) => () => onAction(listing.id, action);
  const menu: SellerMenuItem[] = [];
  let primary: { href: string; label: string } | null = null;
  const editHref = `/account/listings/${listing.id}/edit`;

  const duplicateItem = (): SellerMenuItem => ({
    key: 'duplicate',
    label: 'Duplicate listing',
    onSelect: select('duplicate'),
    disabled: busy || duplicateBlocked,
    title: duplicateBlocked ? duplicateBlockedReason : undefined,
  });

  switch (status) {
    case 'draft':
      primary = { href: editHref, label: 'Edit' };
      menu.push({
        key: 'submit',
        label: 'Submit for review',
        onSelect: select('submit'),
        disabled: busy,
      });
      break;
    case 'pending_review':
      primary = { href: editHref, label: 'View' };
      menu.push({
        key: 'cancel',
        label: 'Cancel review',
        onSelect: select('cancel-review'),
        disabled: busy,
      });
      break;
    case 'active':
      primary = { href: editHref, label: 'Edit' };
      if (sellerVerified && boostsEnabled) {
        menu.push({
          key: 'upgrade',
          label: 'Boost listing',
          onSelect: select('upgrade'),
          disabled: busy,
        });
      }
      if (sellerVerified && featuredEnabled) {
        menu.push({
          key: 'feature',
          label: 'Feature listing',
          onSelect: select('feature'),
          disabled: busy,
        });
      }
      menu.push(
        {
          key: 'pause',
          label: 'Pause listing',
          onSelect: select('pause'),
          disabled: busy,
        },
        {
          key: 'sold',
          label: 'Mark as sold',
          onSelect: select('sold'),
          disabled: busy,
        },
        {
          key: 'end',
          label: 'End listing',
          onSelect: select('end'),
          disabled: busy,
        },
      );
      break;
    case 'paused':
      primary = { href: editHref, label: 'Edit' };
      menu.push(
        {
          key: 'resume',
          label: 'Resume listing',
          onSelect: select('resume'),
          disabled: busy,
        },
        {
          key: 'sold',
          label: 'Mark as sold',
          onSelect: select('sold'),
          disabled: busy,
        },
        {
          key: 'end',
          label: 'End listing',
          onSelect: select('end'),
          disabled: busy,
        },
      );
      break;
    case 'expired':
      primary = { href: editHref, label: 'Edit' };
      menu.push(
        {
          key: 'renew',
          label: 'Renew listing',
          onSelect: select('renew'),
          disabled: busy,
        },
        duplicateItem(),
      );
      break;
    case 'sold':
      menu.push(
        {
          key: 'available',
          label: 'Mark as available again',
          onSelect: select('available'),
          disabled: busy,
        },
        duplicateItem(),
      );
      break;
    case 'ended':
      menu.push(duplicateItem());
      break;
    case 'rejected':
      primary = { href: editHref, label: 'Edit' };
      menu.push({
        key: 'resubmit',
        label: 'Resubmit for review',
        onSelect: select('submit'),
        disabled: busy,
      });
      break;
    case 'flagged':
    case 'under_investigation':
      primary = { href: editHref, label: 'View' };
      menu.push({
        key: 'end',
        label: 'Withdraw listing',
        onSelect: select('end'),
        disabled: busy,
      });
      break;
    case 'suspended_seller':
    case 'removed':
      break;
    default:
      primary = { href: editHref, label: 'Edit' };
  }

  const canSellerDelete =
    status === 'draft' || status === 'rejected' || status === 'pending_review';
  if (canSellerDelete) {
    menu.push({
      key: 'delete',
      label: 'Delete listing',
      onSelect: select('delete'),
      disabled: busy,
      destructive: true,
    });
  }

  const lone = !primary && menu.length === 1 ? menu[0] : null;
  const menuItems = lone ? [] : menu;

  if (layout === 'icons') {
    const icons: IconAction[] = [];
    if (primary) {
      icons.push({
        key: primary.label === 'View' ? 'view' : 'edit',
        label: primary.label === 'View' ? 'View listing' : 'Edit listing',
        href: primary.href,
      });
    }
    for (const item of menu) {
      icons.push({
        key: item.key,
        label: item.label,
        onSelect: item.onSelect,
        disabled: item.disabled,
        title: item.title,
      });
    }
    const columns =
      icons.length >= 4 ? Math.ceil(icons.length / 2) : Math.max(icons.length, 1);

    return (
      <div className={cn('grid w-fit gap-2', iconColumnClass(columns))}>
        {icons.map((item) => {
          const spec = ACTION_ICONS[item.key] ?? { icon: 'eye' as const };
          return (
            <IconActionButton
              key={item.key}
              icon={spec.icon}
              label={item.label}
              caption={shortActionCaption(item.label)}
              href={item.href}
              disabled={item.disabled}
              variant={spec.variant ?? 'default'}
              className={
                spec.variant === 'accent'
                  ? 'border border-[hsl(var(--dashboard-accent))]'
                  : spec.variant === 'danger'
                    ? 'border border-red-200'
                    : undefined
              }
              onClick={item.onSelect}
            />
          );
        })}
      </div>
    );
  }

  return (
    <div className="flex flex-nowrap items-center gap-2">
      {primary ? (
        <Link
          href={primary.href}
          className={cn(
            rowButtonClass,
            'border-[hsl(var(--dashboard-accent))] text-[hsl(var(--dashboard-accent))] hover:bg-[hsl(var(--dashboard-accent)/0.1)]',
          )}
        >
          {primary.label}
        </Link>
      ) : null}
      {lone ? (
        <button
          type="button"
          className={cn(
            rowButtonClass,
            'border-[hsl(var(--dashboard-sidebar-border))] text-[hsl(var(--dashboard-main-fg))] hover:bg-[hsl(var(--dashboard-sidebar-active)/0.5)]',
            'disabled:cursor-not-allowed disabled:opacity-50',
          )}
          disabled={lone.disabled}
          title={lone.title}
          onClick={lone.onSelect}
        >
          {lone.label}
        </button>
      ) : null}
      {menuItems.length > 0 ? (
        <DropdownMenuPortal
          align="end"
          trigger={
            <button
              type="button"
              className={cn(
                rowButtonClass,
                'border-[hsl(var(--dashboard-sidebar-border))] text-[hsl(var(--dashboard-main-fg))] hover:bg-[hsl(var(--dashboard-sidebar-active)/0.5)]',
              )}
              aria-haspopup="menu"
              aria-label={`More actions for ${listing.title}`}
            >
              More
            </button>
          }
        >
          {menuItems.map((item) => (
            <DropdownMenuItem
              key={item.key}
              className="min-h-11"
              destructive={item.destructive}
              disabled={item.disabled}
              title={item.title}
              onClick={item.onSelect}
            >
              {item.label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuPortal>
      ) : null}
    </div>
  );
}

export const DEFAULT_RENEW_PACKAGE: ListingPackageType = 'FREE';
