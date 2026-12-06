import { compactUuid } from '@community-marketplace/utils';
import { describe, expect, it } from 'vitest';

import {
  buildStoreSlugFromName,
  slugifyStoreName,
} from '../src/modules/listings/utils/store-slug.util';

describe('store slug helpers', () => {
  it('slugifies store names without a uniqueness suffix', () => {
    expect(slugifyStoreName('Ziyarat Motors')).toBe('ziyarat-motors');
    expect(buildStoreSlugFromName('Ziyarat Motors')).toBe('ziyarat-motors');
  });

  it('appends a compact id only when a suffix is provided', () => {
    const storeId = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
    expect(buildStoreSlugFromName('Ziyarat Motors', storeId)).toBe(
      `ziyarat-motors-${compactUuid(storeId)}`,
    );
  });
});
