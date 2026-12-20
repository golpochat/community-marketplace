import { describe, expect, it } from 'vitest';

import { categoriesWithActiveListings } from '@/lib/seo/sitemap-data';

describe('categoriesWithActiveListings', () => {
  const categories = [
    { id: 'cat-furniture', slug: 'furniture' },
    { id: 'cat-electronics', slug: 'electronics' },
    { id: 'cat-vehicles', slug: 'vehicles' },
  ];

  it('keeps only categories that currently have active listings', () => {
    expect(
      categoriesWithActiveListings(categories, [
        { categoryId: 'cat-furniture' },
        { categoryId: 'cat-vehicles' },
        { categoryId: 'cat-furniture' },
      ]),
    ).toEqual([
      { id: 'cat-furniture', slug: 'furniture' },
      { id: 'cat-vehicles', slug: 'vehicles' },
    ]);
  });

  it('returns no categories when there are no listings', () => {
    expect(categoriesWithActiveListings(categories, [])).toEqual([]);
  });
});
