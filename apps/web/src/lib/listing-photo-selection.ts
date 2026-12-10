import {
  MAX_UPLOAD_FILE_BYTES,
  MAX_UPLOAD_FILE_LABEL,
} from '@community-marketplace/config/constants';
import { normalizeUploadContentType } from '@community-marketplace/validation';

export const MAX_LISTING_IMAGES = 10;
export const MAX_IMAGE_FILE_BYTES = MAX_UPLOAD_FILE_BYTES;
export const ALLOWED_LISTING_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

export interface ListingPhotoSelectionResult {
  accepted: File[];
  notice: string | null;
}

function listingImageContentType(file: Pick<File, 'type' | 'name'>): string {
  return normalizeUploadContentType(file.type, file.name);
}

function isAllowedListingImage(file: File): boolean {
  return ALLOWED_LISTING_IMAGE_TYPES.has(listingImageContentType(file));
}

/** Filter picker files for listing photos and build user-facing notices. */
export function selectListingPhotos(
  selected: File[],
  slotsLeft: number,
): ListingPhotoSelectionResult {
  if (slotsLeft <= 0) {
    return {
      accepted: [],
      notice: `You've reached the ${MAX_LISTING_IMAGES} photo limit. Remove a photo to add another.`,
    };
  }

  if (selected.length === 0) {
    return { accepted: [], notice: null };
  }

  const invalidType = selected.filter((file) => !isAllowedListingImage(file));
  const oversized = selected.filter(
    (file) => isAllowedListingImage(file) && file.size > MAX_IMAGE_FILE_BYTES,
  );
  let accepted = selected.filter(
    (file) => isAllowedListingImage(file) && file.size <= MAX_IMAGE_FILE_BYTES,
  );

  const messages: string[] = [];

  if (accepted.length > slotsLeft) {
    messages.push(
      `You selected ${selected.length} image${selected.length === 1 ? '' : 's'}. Only ${slotsLeft} more can be added (max ${MAX_LISTING_IMAGES} total).`,
    );
    accepted = accepted.slice(0, slotsLeft);
  }

  if (invalidType.length > 0) {
    const heic = invalidType.filter(
      (file) => /hei[cf]$/i.test(file.name) || /hei[cf]/i.test(file.type),
    );
    messages.push(
      `${invalidType.length} file${invalidType.length === 1 ? ' was' : 's were'} skipped — only JPEG, PNG, or WebP are allowed${
        invalidType.length <= 3
          ? `: ${invalidType.map((file) => file.name).join(', ')}`
          : ''
      }.${
        heic.length > 0
          ? ' iPhone HEIC photos are not accepted. Use Take a photo, or save the picture as JPEG.'
          : ''
      }`,
    );
  }

  if (oversized.length > 0) {
    messages.push(
      `${oversized.length} file${oversized.length === 1 ? '' : 's'} exceed the ${MAX_UPLOAD_FILE_LABEL} limit: ${oversized
        .map((file) => file.name)
        .join(', ')}.`,
    );
  }

  return {
    accepted,
    notice: messages.length > 0 ? messages.join(' ') : null,
  };
}

export function listingPhotoSlotsHelperText(params: {
  totalPhotoCount: number;
  remainingPhotoSlots: number;
  atCapacity: boolean;
}): string {
  const { totalPhotoCount, remainingPhotoSlots, atCapacity } = params;
  if (atCapacity) {
    return `You have ${totalPhotoCount} of ${MAX_LISTING_IMAGES} photos. Remove one below to add another.`;
  }
  const base = `${totalPhotoCount} of ${MAX_LISTING_IMAGES} photos. JPEG, PNG, or WebP. Larger photos are resized to fit ${MAX_UPLOAD_FILE_LABEL}.`;
  if (totalPhotoCount < 1) {
    return `${base} At least one photo is required to submit for review. You can save a draft without photos.`;
  }
  return `${base} You can add ${remainingPhotoSlots} more.`;
}
