import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  GENERIC_LISTING_DRAFT_KEY,
  VEHICLE_LISTING_DRAFT_KEY,
  clearGenericListingDraft,
  clearGenericListingEditDraft,
  clearVehicleListingDraft,
  loadGenericListingDraft,
  loadGenericListingEditDraft,
  peekCreateListingDraft,
  sanitizeAiPreviews,
  saveGenericListingDraft,
  saveGenericListingEditDraft,
  saveVehicleListingDraft,
} from './listing-form-draft';

function installStorageMocks() {
  const local = new Map<string, string>();
  const session = new Map<string, string>();
  const localStorage = {
    getItem: (key: string) => local.get(key) ?? null,
    setItem: (key: string, value: string) => {
      local.set(key, String(value));
    },
    removeItem: (key: string) => {
      local.delete(key);
    },
    clear: () => local.clear(),
  };
  const sessionStorage = {
    getItem: (key: string) => session.get(key) ?? null,
    setItem: (key: string, value: string) => {
      session.set(key, String(value));
    },
    removeItem: (key: string) => {
      session.delete(key);
    },
    clear: () => session.clear(),
  };
  vi.stubGlobal('localStorage', localStorage);
  vi.stubGlobal('sessionStorage', sessionStorage);
  vi.stubGlobal('window', { localStorage, sessionStorage });
  return { local, session };
}

describe('listing-form-draft', () => {
  beforeEach(() => {
    installStorageMocks();
  });

  afterEach(() => {
    clearGenericListingDraft();
    clearVehicleListingDraft();
    clearGenericListingEditDraft('listing-1');
    vi.unstubAllGlobals();
  });

  it('sanitizes preview maps', () => {
    expect(
      sanitizeAiPreviews({
        seo_title: 'Bike for sale',
        description: '  ',
        keywords: 12,
      }),
    ).toEqual({ seo_title: 'Bike for sale' });
  });

  it('persists and restores AI previews across save/load in localStorage', () => {
    saveGenericListingDraft({
      step: 3,
      highestCompletedStep: 2,
      data: { title: 'Old title', categoryId: 'cat-1' },
      aiPreviews: {
        seo_title: 'Great Dublin bike',
        description: 'Lightly used…',
      },
    });

    const draft = loadGenericListingDraft<{ title: string; categoryId: string }>();
    expect(draft?.version).toBe(2);
    expect(draft?.step).toBe(3);
    expect(draft?.aiPreviews).toEqual({
      seo_title: 'Great Dublin bike',
      description: 'Lightly used…',
    });
    expect(draft?.data.title).toBe('Old title');
    expect(localStorage.getItem(GENERIC_LISTING_DRAFT_KEY)).toBeTruthy();
  });

  it('migrates sessionStorage drafts into localStorage', () => {
    sessionStorage.setItem(
      GENERIC_LISTING_DRAFT_KEY,
      JSON.stringify({
        version: 1,
        step: 1,
        highestCompletedStep: 0,
        data: { title: 'Legacy' },
        savedAt: new Date().toISOString(),
      }),
    );
    const draft = loadGenericListingDraft<{ title: string }>();
    expect(draft?.data.title).toBe('Legacy');
    expect(draft?.aiPreviews).toBeUndefined();
    expect(localStorage.getItem(GENERIC_LISTING_DRAFT_KEY)).toBeTruthy();
    expect(sessionStorage.getItem(GENERIC_LISTING_DRAFT_KEY)).toBeNull();
  });

  it('persists edit drafts per listing id', () => {
    saveGenericListingEditDraft('listing-1', {
      step: 2,
      highestCompletedStep: 1,
      data: { title: 'Edited sofa' },
    });
    expect(loadGenericListingEditDraft<{ title: string }>('listing-1')?.data.title).toBe(
      'Edited sofa',
    );
    expect(loadGenericListingEditDraft('listing-2')).toBeNull();
    clearGenericListingEditDraft('listing-1');
    expect(loadGenericListingEditDraft('listing-1')).toBeNull();
  });

  it('peeks the newer create draft for router category restore', () => {
    saveGenericListingDraft({
      step: 1,
      highestCompletedStep: 0,
      data: { categoryId: 'clothing', storeId: 'store-a', title: 'Shirt' },
    });
    // Force vehicle to be newer
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2030-01-02T00:00:00.000Z'));
    saveVehicleListingDraft({
      step: 5,
      highestCompletedStep: 4,
      data: { categoryId: 'vehicles', storeId: 'store-b', make: 'Toyota' },
    });
    vi.useRealTimers();

    const peek = peekCreateListingDraft();
    expect(peek?.kind).toBe('vehicle');
    expect(peek?.categoryId).toBe('vehicles');
    expect(peek?.storeId).toBe('store-b');
    expect(peek?.step).toBe(5);
    expect(localStorage.getItem(VEHICLE_LISTING_DRAFT_KEY)).toBeTruthy();
  });
});
