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
