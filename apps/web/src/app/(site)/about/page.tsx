import Link from 'next/link';

import { Button } from '@community-marketplace/ui';
import { APP_NAME, PLATFORM_COUNTRY_NAME } from '@community-marketplace/config';
import { COMMERCE_PUBLIC_COPY } from '@community-marketplace/utils';

import { FounderCallout } from '@/components/public/founder-story-section';
import { publicPageMetadata } from '@/lib/seo/canonical';

export const metadata = publicPageMetadata({
  title: 'About',
  description: COMMERCE_PUBLIC_COPY.aboutMeta,
  path: '/about',
});

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-h1 text-foreground">About {APP_NAME}</h1>
      <p className="mt-4 text-base text-muted-foreground">
        {APP_NAME} is Ireland&apos;s trusted community marketplace — built so neighbours can buy and
        sell safely. Listing and messaging are free. Card checkout is optional and uses a seller
        service fee so both sides get a receipt.
      </p>

      <div className="mt-8">
        <FounderCallout />
      </div>

      <p className="mt-6 text-muted-foreground leading-relaxed">
        Hi, I&apos;m Sujan. I personally moderate this marketplace to keep it safe for our
        community. We focus on local areas, verified sellers, and simple tools that work on your
        phone.
      </p>

      <p className="mt-4 text-muted-foreground">
        Read our{' '}
        <Link href="/safety" className="text-primary hover:underline">
          safety guide
        </Link>
        ,{' '}
        <Link href="/community-rules" className="text-primary hover:underline">
          community rules
        </Link>
        , and{' '}
        <Link href="/success-stories" className="text-primary hover:underline">
          success stories
        </Link>{' '}
        from sellers across {PLATFORM_COUNTRY_NAME}.
      </p>

      <div className="mt-8 flex flex-wrap gap-4">
        <Link href="/listings">
          <Button>Browse listings</Button>
        </Link>
        <Link href="/auth/register" className="btn-brand-accent h-11 px-5">
          Join the community
        </Link>
      </div>
    </div>
  );
}
