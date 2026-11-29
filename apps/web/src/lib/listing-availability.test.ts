import { describe, expect, it } from 'vitest';

import {
  getListingArchivedPriceCaption,
  getListingUnavailableMessage,
  getListingUnavailableStatusLabel,
  isListingUnavailable,
} from '@/lib/listing-availability';

describe('listing availability', () => {
  it('treats active and reserved listings as available', () => {
    expect(isListingUnavailable('active')).toBe(false);
    expect(isListingUnavailable('reserved')).toBe(false);
    expect(getListingUnavailableMessage('active')).toBeNull();
    expect(getListingUnavailableStatusLabel('reserved')).toBeNull();
  });

  it('labels expired listings as archived, not shoppable', () => {
    expect(isListingUnavailable('expired')).toBe(true);
    expect(getListingUnavailableMessage('expired')).toBe('This listing has expired.');
    expect(getListingUnavailableStatusLabel('expired')).toBe('Expired');
    expect(getListingArchivedPriceCaption('expired')).toBe('Listed at');
  });

  it('uses sold-for copy for sold listings', () => {
    expect(getListingUnavailableStatusLabel('sold')).toBe('Sold');
    expect(getListingArchivedPriceCaption('sold')).toBe('Sold for');
  });
});
