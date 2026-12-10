'use client';

import { Fragment, useEffect, useState, type ReactNode } from 'react';

import { communityService, type CommunityPublicStats } from '@/services/community.service';

const STATIC_TRUST = [
  'Free to list',
  'No commission on cash deals',
  'Dublin & nearby',
] as const;

function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return count === 1 ? singular : plural;
}

function ProofRow({ items }: { items: Array<{ key: string; node: ReactNode }> }) {
  return (
    <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-10 gap-y-2 px-4 text-center text-sm font-medium text-foreground sm:px-6 lg:px-8">
      {items.map((item, index) => (
        <Fragment key={item.key}>
          {index > 0 ? (
            <span aria-hidden className="hidden h-4 w-px bg-border sm:inline" />
          ) : null}
          {item.node}
        </Fragment>
      ))}
    </div>
  );
}

export function SocialProofBar() {
  const [stats, setStats] = useState<CommunityPublicStats | null>(null);

  useEffect(() => {
    void communityService.getStats().then(setStats);
  }, []);

  const liveItems: Array<{ key: string; node: ReactNode }> = [];
  if (stats && stats.soldToday > 0) {
    liveItems.push({
      key: 'sold',
      node: (
        <span>
          <strong className="text-lg font-bold text-primary">
            {stats.soldToday.toLocaleString()}
          </strong>
          <span className="ml-1.5 text-muted-foreground">sold today</span>
        </span>
      ),
    });
  }
  if (stats && stats.newListingsToday > 0) {
    liveItems.push({
      key: 'listings',
      node: (
        <span>
          <strong className="text-lg font-bold text-primary">
            {stats.newListingsToday.toLocaleString()}
          </strong>
          <span className="ml-1.5 text-muted-foreground">
            {pluralize(stats.newListingsToday, 'new listing today', 'new listings today')}
          </span>
        </span>
      ),
    });
  }

  const items =
    liveItems.length > 0
      ? liveItems
      : STATIC_TRUST.map((label) => ({
          key: label,
          node: (
            <span className="text-muted-foreground">
              <strong className="font-semibold text-foreground">{label}</strong>
            </span>
          ),
        }));

  return (
    <section className="border-y border-primary/20 bg-primary/[0.07] py-5">
      <ProofRow items={items} />
    </section>
  );
}
