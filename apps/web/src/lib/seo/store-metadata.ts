import type { SellerStorefront } from '@community-marketplace/types';
import type { Metadata } from 'next';

import { APP_NAME } from '@community-marketplace/config';

import { getOptimizedStoreOgImageUrl, storeOgVersionFromAssets } from '@/lib/og-image';
import { buildStoreCanonicalPath, canonicalMetadata } from '@/lib/seo/canonical';

const DESCRIPTION_MAX = 160;

function truncate(text: string, max: number): string {
  const trimmed = text.trim().replace(/\s+/g, ' ');
  if (trimmed.length <= max) return trimmed;
  return `${trimmed.slice(0, max).trimEnd()}…`;
}

export function buildStoreMetadata(store: SellerStorefront): Metadata {
  const title = store.name;
  const description = truncate(
    store.tagline?.trim() || store.description || `${store.name} on ${APP_NAME}`,
    DESCRIPTION_MAX,
  );
  const version = storeOgVersionFromAssets(store.bannerUrl, store.logoUrl);
  const imageUrl = getOptimizedStoreOgImageUrl(store.slug, { version });
  const canonicalPath = buildStoreCanonicalPath(store.slug);

  const ogImage = {
    url: imageUrl,
    width: 1200,
    height: 630,
    alt: `${store.name} store`,
    type: 'image/jpeg' as const,
  };

  return {
    title,
    description,
    ...canonicalMetadata(canonicalPath),
    openGraph: {
      title: `${store.name} | ${APP_NAME}`,
      description,
      type: 'website',
      url: canonicalPath,
      images: [ogImage],
    },
    twitter: {
      card: 'summary_large_image',
      title: store.name,
      description,
      images: [imageUrl],
    },
  };
}
