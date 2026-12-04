import { describe, expect, it } from 'vitest';

import type { Listing } from '@community-marketplace/types';

import {
  listingNeedsAttentionRowTone,
  partitionSellerListings,
} from './seller-listings-buckets';

function listing(partial: Partial<Listing> & Pick<Listing, 'id' | 'status'>): Listing {
  return {
    title: partial.title ?? partial.id,
    price: 0,
    currency: 'EUR',
    condition: 'good',
    images: [],
    viewCount: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...partial,
  } as Listing;
}

describe('seller-listings-buckets', () => {
  it('partitions attention, live, and other', () => {
    const result = partitionSellerListings([
      listing({ id: '1', status: 'draft' }),
      listing({ id: '2', status: 'pending_review' }),
      listing({ id: '3', status: 'active' }),
      listing({ id: '4', status: 'paused' }),
      listing({ id: '5', status: 'sold' }),
    ]);

    expect(result.attention.map((item) => item.id)).toEqual(['1', '2']);
    expect(result.live.map((item) => item.id)).toEqual(['3', '4']);
    expect(result.other.map((item) => item.id)).toEqual(['5']);
  });

  it('maps row tones for attention statuses', () => {
    expect(listingNeedsAttentionRowTone('draft')).toBe('draft');
    expect(listingNeedsAttentionRowTone('pending_review')).toBe('review');
    expect(listingNeedsAttentionRowTone('rejected')).toBe('alert');
    expect(listingNeedsAttentionRowTone('active')).toBeNull();
  });
});
