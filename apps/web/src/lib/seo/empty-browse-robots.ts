import type { Metadata } from 'next';

import { NOINDEX_ROBOTS } from '@/lib/seo/constants';

/**
 * Google sometimes crawls SearchAction urlTemplate placeholders literally
 * (e.g. `/listings?q={search_term_string}`). Those must not return 200 soft pages.
 */
export function isSeoSearchPlaceholder(value: string | undefined | null): boolean {
  if (!value) return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  return /\{[^}]+\}/.test(trimmed) || trimmed === 'search_term_string';
}

/** Zero-result browse/category pages stay usable but stay out of the index. */
export function emptyBrowseRobots(total: number): Pick<Metadata, 'robots'> | undefined {
  if (total > 0) return undefined;
  return { robots: NOINDEX_ROBOTS };
}
