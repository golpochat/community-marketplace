import type { ListingImage } from '@community-marketplace/types';

/**
 * Prefer the cover photo (lowest order / first in list). Fall back to later
 * images only if the cover URL cannot be fetched.
 */
export async function pickBestListingOgImage(
  images: ListingImage[],
  fetchBuffer: (url: string) => Promise<Buffer | null>,
): Promise<{ buffer: Buffer; url: string } | null> {
  if (images.length === 0) return null;

  const ordered = [...images].sort((a, b) => a.order - b.order);

  for (const image of ordered) {
    const url = image.url?.trim();
    if (!url) continue;

    const buffer = await fetchBuffer(url);
    if (buffer) {
      return { buffer, url };
    }
  }

  return null;
}
