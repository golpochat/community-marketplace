'use client';

import Link from 'next/link';

import type { Listing, ListingPackageType, ListingStatus } from '@community-marketplace/types';
import { IconActionButton, IconActionGroup } from '@community-marketplace/ui-dashboard';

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

  const duplicateButton = (key: string) => (
    <span key={key} title={duplicateBlocked ? duplicateBlockedReason : undefined}>
      <IconActionButton
        icon="plus"
        label="Duplicate listing"
        disabled={busy || duplicateBlocked}
        onClick={() => onAction(listing.id, 'duplicate')}
      />
    </span>
  );

  const editButton = (
    <IconActionButton
      key="edit"
      icon="pencil"
      label="Edit listing"
      variant="accent"
      href={`/account/listings/${listing.id}/edit`}
    />
  );

  const showContinue = status === 'draft' || status === 'rejected';

  const actions: React.ReactNode[] = [];

  switch (status) {
    case 'draft':
      actions.push(
        <IconActionButton
          key="submit"
          icon="send"
          label="Submit for review"
          disabled={busy}
          onClick={() => onAction(listing.id, 'submit')}
        />,
      );
      break;
    case 'pending_review':
      actions.push(
        <IconActionButton
          key="view"
          icon="eye"
          label="View listing"
          href={`/account/listings/${listing.id}/edit`}
        />,
        <IconActionButton
          key="cancel"
          icon="x"
          label="Cancel review"
          disabled={busy}
          onClick={() => onAction(listing.id, 'cancel-review')}
        />,
      );
      break;
    case 'active':
      actions.push(editButton);
      if (sellerVerified && (boostsEnabled || featuredEnabled)) {
        if (boostsEnabled) {
          actions.push(
            <IconActionButton
              key="upgrade"
              icon="check"
              label="Boost listing"
              disabled={busy}
              onClick={() => onAction(listing.id, 'upgrade')}
            />,
          );
        }
        if (featuredEnabled) {
          actions.push(
            <IconActionButton
              key="feature"
              icon="medal"
              label="Feature listing"
              disabled={busy}
              onClick={() => onAction(listing.id, 'feature')}
            />,
          );
        }
      }
      actions.push(
        <IconActionButton
          key="pause"
          icon="archive"
          label="Pause listing"
          disabled={busy}
          onClick={() => onAction(listing.id, 'pause')}
        />,
        <IconActionButton
          key="sold"
          icon="circle-check"
          label="Mark as sold"
          disabled={busy}
          onClick={() => onAction(listing.id, 'sold')}
        />,
        <IconActionButton
          key="end"
          icon="x"
          label="End listing"
          disabled={busy}
          onClick={() => onAction(listing.id, 'end')}
        />,
      );
      break;
    case 'paused':
      actions.push(editButton);
      actions.push(
        <IconActionButton
          key="resume"
          icon="check"
          label="Resume listing"
          disabled={busy}
          onClick={() => onAction(listing.id, 'resume')}
        />,
        <IconActionButton
          key="sold"
          icon="circle-check"
          label="Mark as sold"
          disabled={busy}
          onClick={() => onAction(listing.id, 'sold')}
        />,
        <IconActionButton
          key="end"
          icon="x"
          label="End listing"
          disabled={busy}
          onClick={() => onAction(listing.id, 'end')}
        />,
      );
      break;
    case 'expired':
      actions.push(editButton);
      actions.push(
        <IconActionButton
          key="renew"
          icon="check"
          label="Renew listing"
          disabled={busy}
          onClick={() => onAction(listing.id, 'renew')}
        />,
        duplicateButton('duplicate'),
      );
      break;
    case 'sold':
      actions.push(
        <IconActionButton
          key="available"
          icon="check"
          label="Mark as available again"
          disabled={busy}
          onClick={() => onAction(listing.id, 'available')}
        />,
        duplicateButton('duplicate'),
      );
      break;
    case 'ended':
      actions.push(duplicateButton('duplicate'));
      break;
    case 'rejected':
      actions.push(
        <IconActionButton
          key="resubmit"
          icon="send"
          label="Resubmit for review"
          disabled={busy}
          onClick={() => onAction(listing.id, 'submit')}
        />,
      );
      break;
    case 'flagged':
    case 'under_investigation':
      actions.push(
        <IconActionButton
          key="view"
          icon="eye"
          label="View listing"
          href={`/account/listings/${listing.id}/edit`}
        />,
      );
      break;
    case 'suspended_seller':
      break;
    case 'removed':
      break;
    default:
      actions.push(editButton);
  }

  const canSellerDelete =
    status === 'draft' || status === 'rejected' || status === 'pending_review';
  if (canSellerDelete) {
    actions.push(
      <IconActionButton
        key="delete"
        icon="trash"
        label="Delete listing"
        variant="danger"
        disabled={busy}
        onClick={() => onAction(listing.id, 'delete')}
      />,
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {showContinue ? (
        <Link
          href={`/account/listings/${listing.id}/edit`}
          className="inline-flex items-center rounded-md bg-[hsl(var(--dashboard-accent))] px-2.5 py-1.5 text-xs font-semibold text-white hover:opacity-90"
        >
          Edit draft
        </Link>
      ) : null}
      <IconActionGroup>{actions}</IconActionGroup>
    </div>
  );
}

export const DEFAULT_RENEW_PACKAGE: ListingPackageType = 'FREE';
