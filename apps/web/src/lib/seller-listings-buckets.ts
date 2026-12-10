import type { Listing, ListingStatus } from '@community-marketplace/types';

/** Seller still needs to finish or respond. */
export const SELLER_ATTENTION_STATUSES = new Set<ListingStatus>([
  'draft',
  'rejected',
  'pending_review',
  'flagged',
  'under_investigation',
]);

/** Currently selling or temporarily paused/reserved. */
export const SELLER_LIVE_STATUSES = new Set<ListingStatus>([
  'active',
  'paused',
  'reserved',
]);

export type SellerListingsBucket = 'all' | 'attention' | 'live';

export function isSellerAttentionListing(status: ListingStatus | string): boolean {
  return SELLER_ATTENTION_STATUSES.has(status as ListingStatus);
}

export function isSellerLiveListing(status: ListingStatus | string): boolean {
  return SELLER_LIVE_STATUSES.has(status as ListingStatus);
}

export function partitionSellerListings(listings: Listing[]): {
  attention: Listing[];
  live: Listing[];
  other: Listing[];
} {
  const attention: Listing[] = [];
  const live: Listing[] = [];
  const other: Listing[] = [];
  for (const listing of listings) {
    if (isSellerAttentionListing(listing.status)) {
      attention.push(listing);
    } else if (isSellerLiveListing(listing.status)) {
      live.push(listing);
    } else {
      other.push(listing);
    }
  }
  return { attention, live, other };
}

export function listingNeedsAttentionRowTone(
  status: ListingStatus | string,
): 'draft' | 'review' | 'alert' | null {
  if (status === 'draft') return 'draft';
  if (status === 'pending_review') return 'review';
  if (
    status === 'rejected' ||
    status === 'flagged' ||
    status === 'under_investigation'
  ) {
    return 'alert';
  }
  return null;
}

/**
 * Left-edge + light tint for attention rows. Dark variants stay subtle so
 * title, price, and action icons keep the same contrast as Live rows.
 */
export function listingNeedsAttentionRowClass(
  status: ListingStatus | string,
): string {
  const tone = listingNeedsAttentionRowTone(status);
  if (tone === 'draft') {
    return 'border-l-4 border-l-amber-500 bg-amber-50/50 dark:border-l-amber-400 dark:bg-amber-950/30';
  }
  if (tone === 'review') {
    return 'border-l-4 border-l-sky-500 bg-sky-50/40 dark:border-l-sky-400 dark:bg-sky-950/30';
  }
  if (tone === 'alert') {
    return 'border-l-4 border-l-red-400 bg-red-50/40 dark:border-l-red-400 dark:bg-red-950/30';
  }
  return '';
}
