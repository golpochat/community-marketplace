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

/** Returns the edge-optimized OG image URL for a storefront (1200×630 JPEG). */
export function getOptimizedStoreOgImageUrl(
  slug: string,
  options?: { version?: string },
): string {
  const base = `${getAppUrl()}/api/og/store/${encodeURIComponent(slug)}`;
  if (!options?.version) return base;
  return `${base}?v=${encodeURIComponent(options.version)}`;
}

/** Cache-bust token from branding asset URLs (basename / path tail). */
export function storeOgVersionFromAssets(bannerUrl?: string | null, logoUrl?: string | null): string | undefined {
  const source = bannerUrl?.trim() || logoUrl?.trim();
  if (!source) return undefined;
  try {
    const path = new URL(source).pathname;
    const base = path.split('/').filter(Boolean).pop();
    return base?.replace(/\.[^.]+$/, '') || undefined;
  } catch {
    const base = source.split('/').filter(Boolean).pop();
    return base?.replace(/\.[^.]+$/, '') || undefined;
  }
}
