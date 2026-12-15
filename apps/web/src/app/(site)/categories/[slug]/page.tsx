import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { Suspense } from 'react';

import { parseBrowseFiltersFromRecord } from '@/components/listings/browse/browse-url-filters';
import { ListingsBrowseClient } from '@/components/listings/listings-browse-client';
import { ListingCardSkeleton } from '@/components/shared/skeleton';
import { ContentHubLinks } from '@/components/seo/content-hub-links';
import { PaginationRelLinks } from '@/components/seo/pagination-rel-links';
import {
  buildBrowsePaginationPaths,
  buildCategoryMetadata,
  filtersToParamsKey,
} from '@/lib/seo/browse-metadata';
import { emptyBrowseRobots } from '@/lib/seo/empty-browse-robots';
import {
  LISTING_LOCATIONS,
  buildListingLocationPath,
} from '@/lib/seo/content/locations';
import { fetchBrowsePage, fetchCategoryBySlug } from '@/lib/server-browse';
import { BROWSE_RESULTS_GRID_CLASS } from '@/lib/listing-browse-layout';
import { SITE_PAGE_CLASS } from '@/lib/page-layout';

const CATEGORY_CITY_HUBS = ['dublin', 'cork', 'galway', 'limerick'] as const;

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({
  params,
  searchParams,
}: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const query = await searchParams;
  const category = await fetchCategoryBySlug(slug);
  if (!category) {
    return { title: 'Category not found' };
  }
  const filters = {
    ...parseBrowseFiltersFromRecord(query, 12, [category]),
    categoryId: category.id,
  };
  const { meta } = await fetchBrowsePage(filters);
  return {
    ...buildCategoryMetadata(category, query),
    ...emptyBrowseRobots(meta.total),
  };
}

export default async function CategoryPage({ params, searchParams }: CategoryPageProps) {
  const { slug } = await params;
  const query = await searchParams;
  const category = await fetchCategoryBySlug(slug);
  if (!category) notFound();

  const filters = {
    ...parseBrowseFiltersFromRecord(query, 12, [category]),
    categoryId: category.id,
  };
  const { categories, listings, meta } = await fetchBrowsePage(filters);
  const initialFiltersKey = filtersToParamsKey(filters, categories);
  const totalPages = Math.max(1, Math.ceil(meta.total / meta.limit));
  const pagination = buildBrowsePaginationPaths(
    { ...query, category: category.slug },
    totalPages,
    categories,
  );

  const cityHubs = CATEGORY_CITY_HUBS.map((slug) =>
    LISTING_LOCATIONS.find((location) => location.slug === slug),
  ).filter((location): location is NonNullable<typeof location> => Boolean(location));

  const pageDescription =
    category.description?.trim() && category.description.trim().length >= 60
      ? category.description.trim()
      : `Browse ${category.name.toLowerCase()} for sale from local sellers across Ireland on SellNearby. Free to list — find second-hand deals near you.`;

  return (
    <>
      <PaginationRelLinks prevPath={pagination.prevPath} nextPath={pagination.nextPath} />
      <Suspense
        fallback={
          <div className={SITE_PAGE_CLASS}>
            <div className={BROWSE_RESULTS_GRID_CLASS}>
              {Array.from({ length: 8 }).map((_, i) => (
                <ListingCardSkeleton key={i} />
              ))}
            </div>
          </div>
        }
      >
        <ListingsBrowseClient
          initialCategories={categories}
          initialListings={listings}
          initialMeta={meta}
          initialFiltersKey={initialFiltersKey}
          pathCategoryId={category.id}
          pageTitle={`${category.name} for sale`}
          pageDescription={pageDescription}
          adsContext="category"
        />
      </Suspense>
      <div className="mx-auto max-w-6xl space-y-6 px-4 pb-12 sm:px-6 lg:px-8">
        <nav
          aria-label={`Browse ${category.name} by area`}
          className="rounded-xl border border-border bg-muted/30 p-4 text-sm"
        >
          <p className="font-semibold text-foreground">Browse by area</p>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-muted-foreground">
            {cityHubs.map((location) => (
              <li key={`${location.slug}-category`}>
                <Link
                  href={`/categories/${category.slug}?area=${encodeURIComponent(location.browseArea)}`}
                  className="hover:text-primary"
                >
                  {category.name} in {location.name}
                </Link>
              </li>
            ))}
            {cityHubs.map((location) => (
              <li key={`${location.slug}-hub`}>
                <Link
                  href={buildListingLocationPath(location.slug)}
                  className="hover:text-primary"
                >
                  All {location.name} listings
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <ContentHubLinks variant="compact" />
      </div>
    </>
  );
}
