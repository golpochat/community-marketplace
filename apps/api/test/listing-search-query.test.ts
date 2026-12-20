import { describe, expect, it } from 'vitest';

import {
  categoryMatchesSearchTerms,
  expandListingSearchTerms,
  LISTING_CATEGORY_SEARCH_SYNONYMS,
} from '../src/modules/listings/utils/listing-search-query.util';

const clothing = { name: 'Clothing', slug: 'clothing' };
const furniture = { name: 'Furniture', slug: 'furniture' };

describe('listing search category matching', () => {
  it('expands clothes to the clothing category', () => {
    expect(expandListingSearchTerms('clothes')).toEqual(
      expect.arrayContaining(['clothes', 'clothing']),
    );
  });

  it('matches a jacket category query for clothes and clothing', () => {
    expect(categoryMatchesSearchTerms(clothing, expandListingSearchTerms('clothes'))).toBe(true);
    expect(categoryMatchesSearchTerms(clothing, expandListingSearchTerms('clothing'))).toBe(true);
    expect(categoryMatchesSearchTerms(clothing, expandListingSearchTerms('jacket'))).toBe(false);
    expect(categoryMatchesSearchTerms(furniture, expandListingSearchTerms('clothes'))).toBe(false);
  });

  it('keeps clothes and clothing as Meilisearch synonyms', () => {
    expect(LISTING_CATEGORY_SEARCH_SYNONYMS.clothes).toEqual(
      expect.arrayContaining(['clothing']),
    );
    expect(LISTING_CATEGORY_SEARCH_SYNONYMS.clothing).toEqual(
      expect.arrayContaining(['clothes']),
    );
  });
});
