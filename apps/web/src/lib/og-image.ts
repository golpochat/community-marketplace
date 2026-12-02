import { getAppUrl } from '@/lib/site-url';

/** Returns the edge-optimized OG image URL for a listing (1200×630 JPEG). */
export function getOptimizedOgImageUrl(
  listingId: string,
  options?: { version?: string },
): string {
  const base = `${getAppUrl()}/api/og/listing/${listingId}`;
  if (!options?.version) return base;
  return `${base}?v=${encodeURIComponent(options.version)}`;
}
