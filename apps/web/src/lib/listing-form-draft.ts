/** Browser draft for listing wizards (create + edit). Images/File objects are not persisted. */

export const GENERIC_LISTING_DRAFT_KEY = 'cm-listing-create-draft';
export const VEHICLE_LISTING_DRAFT_KEY = 'cm-vehicle-listing-create-draft';

const GENERIC_LISTING_EDIT_DRAFT_PREFIX = 'cm-listing-edit-draft:';
const VEHICLE_LISTING_EDIT_DRAFT_PREFIX = 'cm-vehicle-listing-edit-draft:';

/** v1 = form fields only; v2 = form fields + AI previews (paid output). */
const DRAFT_VERSION = 2 as const;
const SUPPORTED_DRAFT_VERSIONS = new Set([1, 2]);

export type ListingAiPreviewMap = Partial<Record<string, string>>;

export type DraftEnvelope<T> = {
  version: number;
  step: number;
  highestCompletedStep: number;
  data: T;
  /** Last AI outputs by task — survives refresh so spent credits keep their text. */
  aiPreviews?: ListingAiPreviewMap;
  savedAt: string;
};

export type SaveListingDraftPayload<T> = {
  step: number;
  highestCompletedStep: number;
  data: T;
  aiPreviews?: ListingAiPreviewMap;
};

export type CreateListingDraftPeek = {
  kind: 'generic' | 'vehicle';
  step: number;
  highestCompletedStep: number;
  categoryId?: string;
  storeId?: string;
  savedAt: string;
};

function genericEditDraftKey(listingId: string): string {
  return `${GENERIC_LISTING_EDIT_DRAFT_PREFIX}${listingId}`;
}

function vehicleEditDraftKey(listingId: string): string {
  return `${VEHICLE_LISTING_EDIT_DRAFT_PREFIX}${listingId}`;
}

function storage(): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function sessionStore(): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

/** Prefer localStorage; migrate any leftover sessionStorage draft once. */
function readRaw(key: string): string | null {
  const local = storage();
  const session = sessionStore();
  const fromLocal = local?.getItem(key) ?? null;
  if (fromLocal) return fromLocal;
  const fromSession = session?.getItem(key) ?? null;
  if (fromSession && local) {
    try {
      local.setItem(key, fromSession);
      session?.removeItem(key);
    } catch {
      // Quota / private mode — still return session value for this read
    }
  }
  return fromSession;
}

function writeRaw(key: string, value: string): void {
  const local = storage();
  if (!local) return;
  try {
    local.setItem(key, value);
    sessionStore()?.removeItem(key);
  } catch {
    // Quota or private mode — ignore
  }
}

function removeRaw(key: string): void {
  try {
    storage()?.removeItem(key);
    sessionStore()?.removeItem(key);
  } catch {
    // ignore
  }
}

function readDraft<T>(key: string): DraftEnvelope<T> | null {
  try {
    const raw = readRaw(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DraftEnvelope<T>;
    if (
      !SUPPORTED_DRAFT_VERSIONS.has(parsed?.version) ||
      typeof parsed.step !== 'number' ||
      !parsed.data ||
      typeof parsed.data !== 'object'
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeDraft<T>(key: string, payload: SaveListingDraftPayload<T>): void {
  try {
    const envelope: DraftEnvelope<T> = {
      version: DRAFT_VERSION,
      step: payload.step,
      highestCompletedStep: payload.highestCompletedStep,
      data: payload.data,
      ...(payload.aiPreviews && Object.keys(payload.aiPreviews).length > 0
        ? { aiPreviews: payload.aiPreviews }
        : {}),
      savedAt: new Date().toISOString(),
    };
    writeRaw(key, JSON.stringify(envelope));
  } catch {
    // ignore
  }
}

function clearDraft(key: string): void {
  removeRaw(key);
}

export function loadGenericListingDraft<T>(): DraftEnvelope<T> | null {
  return readDraft<T>(GENERIC_LISTING_DRAFT_KEY);
}

export function saveGenericListingDraft<T>(payload: SaveListingDraftPayload<T>): void {
  writeDraft(GENERIC_LISTING_DRAFT_KEY, payload);
}

export function clearGenericListingDraft(): void {
  clearDraft(GENERIC_LISTING_DRAFT_KEY);
}

export function loadVehicleListingDraft<T>(): DraftEnvelope<T> | null {
  return readDraft<T>(VEHICLE_LISTING_DRAFT_KEY);
}

export function saveVehicleListingDraft<T>(payload: SaveListingDraftPayload<T>): void {
  writeDraft(VEHICLE_LISTING_DRAFT_KEY, payload);
}

export function clearVehicleListingDraft(): void {
  clearDraft(VEHICLE_LISTING_DRAFT_KEY);
}

export function loadGenericListingEditDraft<T>(
  listingId: string,
): DraftEnvelope<T> | null {
  if (!listingId.trim()) return null;
  return readDraft<T>(genericEditDraftKey(listingId));
}

export function saveGenericListingEditDraft<T>(
  listingId: string,
  payload: SaveListingDraftPayload<T>,
): void {
  if (!listingId.trim()) return;
  writeDraft(genericEditDraftKey(listingId), payload);
}

export function clearGenericListingEditDraft(listingId: string): void {
  if (!listingId.trim()) return;
  clearDraft(genericEditDraftKey(listingId));
}

export function loadVehicleListingEditDraft<T>(
  listingId: string,
): DraftEnvelope<T> | null {
  if (!listingId.trim()) return null;
  return readDraft<T>(vehicleEditDraftKey(listingId));
}

export function saveVehicleListingEditDraft<T>(
  listingId: string,
  payload: SaveListingDraftPayload<T>,
): void {
  if (!listingId.trim()) return;
  writeDraft(vehicleEditDraftKey(listingId), payload);
}

export function clearVehicleListingEditDraft(listingId: string): void {
  if (!listingId.trim()) return;
  clearDraft(vehicleEditDraftKey(listingId));
}

function peekFromEnvelope<T extends { categoryId?: string; storeId?: string }>(
  kind: 'generic' | 'vehicle',
  draft: DraftEnvelope<T> | null,
): CreateListingDraftPeek | null {
  if (!draft?.data) return null;
  return {
    kind,
    step: draft.step,
    highestCompletedStep: draft.highestCompletedStep,
    categoryId:
      typeof draft.data.categoryId === 'string' && draft.data.categoryId.trim()
        ? draft.data.categoryId
        : undefined,
    storeId:
      typeof draft.data.storeId === 'string' && draft.data.storeId.trim()
        ? draft.data.storeId
        : undefined,
    savedAt: draft.savedAt,
  };
}

/**
 * Prefer the newer create draft so the router can remount the matching
 * generic vs vehicle wizard after refresh.
 */
export function peekCreateListingDraft(): CreateListingDraftPeek | null {
  const generic = peekFromEnvelope(
    'generic',
    loadGenericListingDraft<{ categoryId?: string; storeId?: string }>(),
  );
  const vehicle = peekFromEnvelope(
    'vehicle',
    loadVehicleListingDraft<{ categoryId?: string; storeId?: string }>(),
  );
  if (!generic) return vehicle;
  if (!vehicle) return generic;
  return Date.parse(vehicle.savedAt) > Date.parse(generic.savedAt)
    ? vehicle
    : generic;
}

/** Normalize stored preview map (drop empty strings). */
export function sanitizeAiPreviews(
  value: unknown,
): ListingAiPreviewMap | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  const out: ListingAiPreviewMap = {};
  for (const [task, text] of Object.entries(value as Record<string, unknown>)) {
    if (typeof text === 'string' && text.trim()) {
      out[task] = text;
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
}
