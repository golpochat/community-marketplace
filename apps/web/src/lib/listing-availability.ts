import type { ListingStatus } from '@community-marketplace/types';

const UNAVAILABLE_MESSAGES: Partial<Record<ListingStatus, string>> = {
  sold: 'This item has been marked as sold.',
  expired: 'This listing has expired.',
  ended: 'This listing is no longer available.',
  removed: 'This listing has been removed.',
  rejected: 'This listing is not available.',
  flagged: 'This listing is under review.',
  under_investigation: 'This listing is under review.',
  suspended_seller: 'This listing is temporarily unavailable.',
  paused: 'This listing is temporarily unavailable.',
  draft: 'This listing is not published yet.',
  pending_review: 'This listing is not published yet.',
};

const UNAVAILABLE_STATUS_LABELS: Partial<Record<ListingStatus, string>> = {
  sold: 'Sold',
  expired: 'Expired',
  ended: 'Ended',
  removed: 'Removed',
  rejected: 'Unavailable',
  flagged: 'Under review',
  under_investigation: 'Under review',
  suspended_seller: 'Unavailable',
  paused: 'Temporarily unavailable',
  draft: 'Not published',
  pending_review: 'Not published',
};

export function isListingUnavailable(status: ListingStatus): boolean {
  return status !== 'active' && status !== 'reserved';
}

export function getListingUnavailableMessage(status: ListingStatus): string | null {
  if (!isListingUnavailable(status)) return null;
  return UNAVAILABLE_MESSAGES[status] ?? 'This listing is not available.';
}

export function getListingUnavailableStatusLabel(status: ListingStatus): string | null {
  if (!isListingUnavailable(status)) return null;
  return UNAVAILABLE_STATUS_LABELS[status] ?? 'Unavailable';
}

export function getListingArchivedPriceCaption(status: ListingStatus): string {
  return status === 'sold' ? 'Sold for' : 'Listed at';
}
