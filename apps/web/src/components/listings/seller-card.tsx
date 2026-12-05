'use client';

import Link from 'next/link';

import type {
  ListingSellerSummary,
  ListingStoreSummary,
} from '@community-marketplace/types';
import { Button } from '@community-marketplace/ui';
import { Phone } from 'lucide-react';

import { Avatar } from '@/components/shared/avatar';
import { SellerRatingDisplay } from '@/components/trust/seller-rating-display';
import { SellerTrustBadges } from '@/components/trust/seller-trust-badges';
import { VerifiedSellerIcon } from '@/components/trust/verified-seller-icon';
import { resolveCommunityLabel } from '@community-marketplace/utils';

interface SellerCardProps {
  seller?: ListingSellerSummary;
  /** Listing’s storefront — logo is per-store and preferred over account avatar. */
  store?: ListingStoreSummary;
  sellerName?: string;
  sellerSlug?: string;
  verified?: boolean;
  memberSince?: string;
  location?: string;
  showCallButton?: boolean;
  listingId?: string;
  compact?: boolean;
  className?: string;
}

function formatMemberSince(iso?: string): string | undefined {
  if (!iso) return undefined;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return undefined;
  return date.toLocaleDateString('en-IE', { month: 'long', year: 'numeric' });
}

export function SellerCard({
  seller,
  store,
  sellerName,
  sellerSlug,
  verified,
  memberSince,
  location,
  showCallButton = false,
  listingId,
  compact = false,
  className,
}: SellerCardProps) {
  const name =
    store?.name?.trim() || seller?.displayName?.trim() || sellerName || 'Community seller';
  const joined = formatMemberSince(memberSince ?? seller?.memberSince);
  const storeHref = sellerSlug
    ? `/store/${sellerSlug}`
    : store?.slug
      ? `/store/${store.slug}`
      : undefined;
  const activeCount = seller?.activeListingCount;
  const soldCount = seller?.soldCount;
  const phone = seller?.phone;
  const listingsHref = storeHref ?? (seller?.id ? `/listings?seller=${seller.id}` : undefined);
  const communityLabel = resolveCommunityLabel(location);
  const isVerified = verified ?? seller?.verified;
  const hasLiveListings = typeof activeCount !== 'number' || activeCount > 0;
  const showStoreButton = Boolean(storeHref && hasLiveListings);
  const imageSrc = store?.logoUrl?.trim() || seller?.avatarUrl?.trim() || undefined;

  return (
    <div className={className}>
      <div className="flex items-start gap-3">
        <Avatar name={name} src={imageSrc} size={compact ? 'md' : 'lg'} />
        <div className="min-w-0 flex-1 space-y-1.5">
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="font-semibold text-foreground">{name}</p>
              {isVerified ? <VerifiedSellerIcon size="md" /> : null}
            </div>
            {location && (
              <p className="text-sm text-muted-foreground">
                {location}
                {communityLabel && (
                  <span className="text-primary"> · {communityLabel}</span>
                )}
              </p>
            )}
          </div>

          <SellerRatingDisplay
            averageRating={seller?.averageRating}
            reviewCount={seller?.reviewCount}
            size={compact ? 'sm' : 'md'}
          />

          <SellerTrustBadges
            variant="compact"
            verified={false}
            phoneVerified={seller?.phoneVerified}
            memberSince={memberSince ?? seller?.memberSince}
            soldCount={soldCount}
            averageRating={seller?.averageRating}
            reviewCount={seller?.reviewCount}
            isAmbassador={seller?.isAmbassador}
            isBusiness={seller?.isBusiness}
          />

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            {joined && <span>Member since {joined}</span>}
            {typeof activeCount === 'number' &&
              (activeCount > 0 && listingsHref ? (
                <Link
                  href={listingsHref}
                  className="font-medium text-primary hover:underline"
                  {...(listingId ? { 'aria-label': `View ${activeCount} active listings from ${name}` } : {})}
                >
                  {activeCount} active listing{activeCount === 1 ? '' : 's'}
                </Link>
              ) : (
                <span>
                  {activeCount} active listing{activeCount === 1 ? '' : 's'}
                </span>
              ))}
            {typeof soldCount === 'number' && soldCount > 0 && (
              <span>{soldCount} sold</span>
            )}
          </div>
        </div>
      </div>

      {(showCallButton && phone) || showStoreButton ? (
        <div className={`grid gap-2 ${compact ? 'mt-3' : 'mt-4'} ${showCallButton && phone && showStoreButton ? 'sm:grid-cols-2' : ''}`}>
          {showCallButton && phone && (
            <a href={`tel:${phone}`} className={showStoreButton ? '' : 'block'}>
              <Button type="button" variant="outline" className="w-full" size={compact ? 'sm' : 'default'}>
                <Phone className="mr-2 h-4 w-4" aria-hidden />
                Call seller
              </Button>
            </a>
          )}
          {showStoreButton && storeHref && (
            <Link href={storeHref} className="block">
              <Button type="button" variant="outline" className="w-full" size={compact ? 'sm' : 'default'}>
                Visit store
              </Button>
            </Link>
          )}
        </div>
      ) : null}
    </div>
  );
}
