'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';

import { COMMERCE_PUBLIC_COPY } from '@community-marketplace/utils';
import { Button } from '@community-marketplace/ui';
import { Search } from 'lucide-react';

import { useAuth } from '@/hooks/use-auth';
import { getUserNavLinks } from '@/lib/user-nav-routes';
import { WEB_APP_ROUTES } from '@/lib/rbac-routes';

const TRUST_PILLS = [
  'Free to list',
  'No commission on cash',
  'Chat & meet nearby',
] as const;

export function HeroSection() {
  const router = useRouter();
  const { user, isAuthenticated, dashboardPath } = useAuth();
  const [query, setQuery] = useState('');
  const hasAuthState = isAuthenticated || !!user;
  const sellHref =
    user && dashboardPath
      ? getUserNavLinks(user.role, dashboardPath).sellItem
      : WEB_APP_ROUTES.accountSelling;

  const onSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const q = query.trim();
    if (q) {
      router.push(`${WEB_APP_ROUTES.listings}?q=${encodeURIComponent(q)}`);
      return;
    }
    router.push(WEB_APP_ROUTES.listings);
  };

  return (
    <section className="relative overflow-hidden border-b border-border/50">
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_70%_-10%,hsl(var(--brand-primary)/0.18),transparent_55%)]"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -bottom-32 -left-32 h-96 w-96 rounded-full bg-[hsl(var(--brand-accent)/0.12)] blur-3xl"
        aria-hidden
      />

      <div className="relative mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-[1.2fr_0.8fr] lg:items-center lg:gap-12 lg:px-8 lg:py-16">
        <div className="max-w-xl text-left">
          <p className="inline-flex items-center rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
            Buy, sell &amp; share locally
          </p>
          <h1 className="text-display mt-4 text-foreground sm:mt-5">
            Your community marketplace —{' '}
            <span className="text-primary">free to start</span>
          </h1>
          <p className="text-body-lg mt-4 max-w-lg sm:mt-5">{COMMERCE_PUBLIC_COPY.heroBody}</p>

          <form onSubmit={onSearch} className="mt-6 sm:mt-8" role="search">
            <label htmlFor="home-search" className="sr-only">
              Search listings
            </label>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
              <div className="relative min-w-0 flex-1">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden
                />
                <input
                  id="home-search"
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="What are you looking for?"
                  autoComplete="off"
                  className="h-12 w-full rounded-xl border border-border bg-card pl-10 pr-3 text-base text-foreground shadow-brand-sm outline-none ring-primary/30 placeholder:text-muted-foreground focus:border-primary focus:ring-2"
                />
              </div>
              <Button type="submit" size="lg" className="h-12 shrink-0 px-6 text-base shadow-brand-md">
                Search
              </Button>
            </div>
          </form>

          <ul className="mt-5 flex flex-wrap gap-2 sm:mt-6">
            {TRUST_PILLS.map((label) => (
              <li
                key={label}
                className="inline-flex items-center rounded-full border border-border/80 bg-card px-3 py-1.5 text-sm font-medium text-foreground shadow-brand-sm"
              >
                {label}
              </li>
            ))}
          </ul>

          <div className="mt-6 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:items-center">
            <Link href={WEB_APP_ROUTES.listings}>
              <Button
                size="lg"
                variant="outline"
                className="h-12 w-full px-8 text-base sm:w-auto"
              >
                Browse listings
              </Button>
            </Link>
            {hasAuthState ? (
              <Link href={sellHref}>
                <span className="btn-brand-accent inline-flex h-12 w-full items-center justify-center px-8 text-base sm:w-auto">
                  Start selling
                </span>
              </Link>
            ) : (
              <Link href={WEB_APP_ROUTES.registerSeller}>
                <span className="btn-brand-accent inline-flex h-12 w-full items-center justify-center px-8 text-base sm:w-auto">
                  Start selling
                </span>
              </Link>
            )}
          </div>
        </div>

        <div className="relative mx-auto hidden w-full max-w-sm items-center justify-center lg:flex lg:max-w-none">
          <div
            className="absolute inset-4 rounded-[2rem] bg-gradient-to-br from-primary/20 via-transparent to-[hsl(var(--brand-accent)/0.15)] blur-2xl"
            aria-hidden
          />
          <div className="surface-section relative flex flex-col items-center gap-5 p-8">
            <Image
              src="/brand/sellnearby/svg/icon-mark.svg"
              alt=""
              width={160}
              height={160}
              className="h-36 w-36"
              priority
            />
            <p className="text-center text-sm font-medium text-muted-foreground">
              Discover listings from neighbours nearby — Ireland&apos;s community marketplace.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
