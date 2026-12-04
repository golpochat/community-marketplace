import type {
  DeliveryZone,
  Listing,
  ListingDeliverySelection,
  SellerStorefront,
} from '@community-marketplace/types';

import {
  APP_NAME,
  APP_SHORT_NAME,
  PLATFORM_COUNTRY_CODE,
  PLATFORM_COUNTRY_NAME,
} from '@community-marketplace/config';

import { buildCategoryCanonicalPath } from '@/lib/seo/canonical';
import { absoluteUrl } from '@/lib/seo/canonical';
import { HELP_FAQ_ITEMS } from '@/lib/seo/help-faq';
import { buildListingPath } from '@/lib/listing-slug';
import { PLATFORM_SUPPORT_EMAIL } from '@/lib/constants';
import { getAppUrl } from '@/lib/site-url';

/** Aligns with DEFAULT_STORE_POLICIES (“within 14 days”). */
const LISTING_RETURN_WINDOW_DAYS = 14;

type DayRange = { minValue: number; maxValue: number };

function shippingDayRange(zone?: DeliveryZone): {
  handlingTime: DayRange;
  transitTime: DayRange;
} {
  switch (zone) {
    case 'COLLECTION':
      return {
        handlingTime: { minValue: 0, maxValue: 1 },
        transitTime: { minValue: 0, maxValue: 0 },
      };
    case 'LOCAL':
      return {
        handlingTime: { minValue: 0, maxValue: 1 },
        transitTime: { minValue: 0, maxValue: 2 },
      };
    case 'NATIONAL':
      return {
        handlingTime: { minValue: 1, maxValue: 2 },
        transitTime: { minValue: 1, maxValue: 5 },
      };
    case 'CUSTOM':
    default:
      return {
        handlingTime: { minValue: 0, maxValue: 2 },
        transitTime: { minValue: 0, maxValue: 5 },
      };
  }
}

function buildOfferShippingDetails(
  currency: string,
  option?: ListingDeliverySelection,
): Record<string, unknown> {
  const zone = option?.zone ?? 'COLLECTION';
  const rate = option?.customPrice ?? option?.price ?? 0;
  const { handlingTime, transitTime } = shippingDayRange(zone);

  return {
    '@type': 'OfferShippingDetails',
    shippingRate: {
      '@type': 'MonetaryAmount',
      value: rate,
      currency,
    },
    shippingDestination: {
      '@type': 'DefinedRegion',
      addressCountry: PLATFORM_COUNTRY_CODE,
    },
    deliveryTime: {
      '@type': 'ShippingDeliveryTime',
      handlingTime: {
        '@type': 'QuantitativeValue',
        ...handlingTime,
        unitCode: 'DAY',
      },
      transitTime: {
        '@type': 'QuantitativeValue',
        ...transitTime,
        unitCode: 'DAY',
      },
    },
  };
}

/** Merchant listings: shipping from listing delivery options, else collection €0 IE. */
export function buildListingShippingDetails(
  listing: Listing,
): Record<string, unknown> | Record<string, unknown>[] {
  const options = listing.deliveryOptions?.filter(Boolean) ?? [];
  if (options.length === 0) {
    return buildOfferShippingDetails(listing.currency);
  }
  const details = options.map((option) =>
    buildOfferShippingDetails(listing.currency, option),
  );
  return details.length === 1 ? details[0]! : details;
}

/** Merchant listings: 14-day discuss-return window (store default policy). */
export function buildListingMerchantReturnPolicy(): Record<string, unknown> {
  return {
    '@type': 'MerchantReturnPolicy',
    applicableCountry: PLATFORM_COUNTRY_CODE,
    returnPolicyCategory:
      'https://schema.org/MerchantReturnFiniteReturnWindow',
    merchantReturnDays: LISTING_RETURN_WINDOW_DAYS,
    returnMethod: [
      'https://schema.org/ReturnInStore',
      'https://schema.org/ReturnByMail',
    ],
    returnFees: 'https://schema.org/ReturnFeesCustomerResponsibility',
    merchantReturnLink: absoluteUrl('/terms'),
  };
}

export function buildOrganizationSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: APP_NAME,
    alternateName: APP_SHORT_NAME,
    url: getAppUrl(),
    logo: absoluteUrl('/brand/sellnearby/png/icon-app-rounded.png'),
    email: PLATFORM_SUPPORT_EMAIL,
    areaServed: {
      '@type': 'Country',
      name: PLATFORM_COUNTRY_NAME,
    },
  };
}

export function buildWebSiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: APP_NAME,
    url: getAppUrl(),
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${getAppUrl()}/listings?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };
}

export function buildFaqPageSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: HELP_FAQ_ITEMS.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}

export function buildListingBreadcrumbSchema(listing: Listing) {
  const items: Array<{ name: string; path: string }> = [
    { name: 'Home', path: '/' },
    { name: 'Listings', path: '/listings' },
  ];

  if (listing.category?.slug && listing.category.name) {
    items.push({
      name: listing.category.name,
      path: buildCategoryCanonicalPath(listing.category.slug),
    });
  }

  items.push({
    name: listing.title,
    path: buildListingPath(listing),
  });

  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function buildLocalBusinessSchema(store: SellerStorefront) {
  const address =
    store.contact?.city || store.contact?.addressLine || store.location
      ? {
          '@type': 'PostalAddress' as const,
          ...(store.contact?.addressLine ? { streetAddress: store.contact.addressLine } : {}),
          addressLocality: store.contact?.city ?? store.location,
        }
      : undefined;

  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: store.name,
    description: store.description?.trim() || store.tagline?.trim() || undefined,
    url: absoluteUrl(`/store/${store.slug}`),
    ...(store.logoUrl || store.bannerUrl ? { image: store.bannerUrl ?? store.logoUrl } : {}),
    ...(address ? { address } : {}),
  };

  if (store.analytics.reviewCount > 0) {
    schema.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: store.analytics.averageRating,
      reviewCount: store.analytics.reviewCount,
    };
  }

  return schema;
}
