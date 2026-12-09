import { HeroSection } from '@/components/public/hero-section';
import { CategoryShortcuts } from '@/components/public/category-shortcuts';
import { FeaturedListings } from '@/components/public/featured-listings';
import { FeaturedStores } from '@/components/public/featured-stores';
import { HowItWorks } from '@/components/public/how-it-works';
import { TrustSection } from '@/components/public/trust-section';
import { SocialProofBar } from '@/components/public/social-proof-bar';
import { FounderStorySection } from '@/components/public/founder-story-section';
import { LocalFeedSection } from '@/components/public/local-feed-section';
import { DisplayAdsSection } from '@/components/ads/display-ads-section';
import { HomepageJsonLd } from '@/components/seo/homepage-json-ld';
import { canonicalMetadata } from '@/lib/seo/canonical';
import {
  DEFAULT_OG_DESCRIPTION,
  DEFAULT_OG_TITLE,
  DEFAULT_OPEN_GRAPH,
  DEFAULT_TWITTER,
} from '@/lib/seo/og-default';
import { listingsService } from '@/services/listings.service';
import { storefrontService } from '@/services/storefront.service';

export const metadata = {
  title: {
    absolute: DEFAULT_OG_TITLE,
  },
  description: DEFAULT_OG_DESCRIPTION,
  ...canonicalMetadata('/'),
  openGraph: {
    ...DEFAULT_OPEN_GRAPH,
    url: '/',
  },
  twitter: DEFAULT_TWITTER,
};

export default async function HomePage() {
  const [categories, featuredListings, featuredStores, newestFallback] = await Promise.all([
    listingsService.getCategories(),
    listingsService.getFeatured({ placement: 'homepage', limit: 8 }),
    storefrontService.getFeaturedStores(6),
    listingsService.search({ page: 1, limit: 8, sort: 'newest' }),
  ]);

  const featured =
    featuredListings.length > 0 ? featuredListings : newestFallback.data;

  return (
    <>
      <HomepageJsonLd />
      <HeroSection />
      <SocialProofBar />
      <DisplayAdsSection context="homepage" className="mx-auto max-w-6xl px-4 py-4 sm:px-6 lg:px-8" />
      <CategoryShortcuts categories={categories} />
      <LocalFeedSection />
      <FeaturedStores stores={featuredStores} />
      <FeaturedListings listings={featured} isPromoted={featuredListings.length > 0} />
      <FounderStorySection />
      <HowItWorks />
      <TrustSection />
    </>
  );
}
