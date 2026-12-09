import Link from 'next/link';

import type { Listing, ListingSummary } from '@community-marketplace/types';
import { Button } from '@community-marketplace/ui';

import { Gallery } from '@/components/listings/gallery';
import { ListingBadge } from '@/components/listings/listing-badge';
import { ListingDetailSidebar } from '@/components/listings/listing-detail-sidebar';
import { SimilarListings } from '@/components/listings/similar-listings';
import { getListingUnavailableStatusLabel } from '@/lib/listing-availability';
import {
  LISTING_DETAIL_GRID_CLASS,
  LISTING_DETAIL_MAIN_CLASS,
  SITE_PAGE_CLASS,
} from '@/lib/page-layout';
import { WEB_APP_ROUTES } from '@/lib/rbac-routes';

interface ListingDetailUnavailableProps {
  listing: Listing;
  message: string;
  similar: ListingSummary[];
  initialSaved?: boolean;
}

export function ListingDetailUnavailable({
  listing,
  message,
  similar,
  initialSaved,
}: ListingDetailUnavailableProps) {
  const statusLabel = getListingUnavailableStatusLabel(listing.status) ?? 'Unavailable';
  const categoryHref = listing.category?.slug
    ? `/categories/${listing.category.slug}`
    : WEB_APP_ROUTES.listings;
  const browseLabel = listing.category?.name
    ? `Browse ${listing.category.name}`
    : 'Browse listings';

  return (
    <div className={SITE_PAGE_CLASS}>
      <Link href={WEB_APP_ROUTES.listings} className="text-sm text-primary hover:text-primary/90">
        ← Back to listings
      </Link>

      <div className={`mt-6 ${LISTING_DETAIL_GRID_CLASS}`}>
        <div className={`order-1 space-y-2 lg:col-start-1 lg:row-start-1 ${LISTING_DETAIL_MAIN_CLASS}`}>
          <h1 className="text-2xl font-bold text-foreground sm:text-3xl">{listing.title}</h1>
          <p className="text-muted-foreground">{message}</p>
        </div>

        <div className={`order-2 lg:col-start-1 lg:row-start-2 ${LISTING_DETAIL_MAIN_CLASS}`}>
          <div className="relative">
            <Gallery images={listing.images} title={listing.title} />
            <ListingBadge tone="default" className="pointer-events-none absolute left-3 top-3 z-20">
              {statusLabel}
            </ListingBadge>
          </div>
        </div>

        <aside className="order-3 min-w-0 lg:col-start-2 lg:row-start-1 lg:row-span-2">
          <ListingDetailSidebar
            listing={listing}
            initialSaved={initialSaved}
            compact
            hideActions
          />
        </aside>
      </div>

      {similar.length > 0 ? (
        <SimilarListings
          listings={similar}
          categoryName={listing.category?.name}
          categorySlug={listing.category?.slug}
        />
      ) : (
        <section className="mt-12 border-t border-border pt-8">
          <h2 className="text-xl font-semibold text-foreground">Looking for something else?</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            This listing is no longer available. Browse other items from the community.
          </p>
          <Button asChild className="mt-4">
            <Link href={categoryHref}>{browseLabel}</Link>
          </Button>
        </section>
      )}
    </div>
  );
}
