'use client';

import { Fragment, useEffect, useState } from 'react';

import { communityService, type CommunityPublicStats } from '@/services/community.service';

function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return count === 1 ? singular : plural;
}

export function SocialProofBar() {
  const [stats, setStats] = useState<CommunityPublicStats | null>(null);

  useEffect(() => {
    void communityService.getStats().then(setStats);
  }, []);

  if (!stats) return null;

  const items: Array<{ key: string; value: number; label: string }> = [];
  if (stats.soldToday > 0) {
    items.push({
      key: 'sold',
      value: stats.soldToday,
      label: 'sold today',
    });
  }
  if (stats.newListingsToday > 0) {
    items.push({
      key: 'listings',
      value: stats.newListingsToday,
      label: pluralize(stats.newListingsToday, 'new listing today', 'new listings today'),
    });
  }

  // No vanity headcount. Hide the bar until there is real daily activity to show.
  if (items.length === 0) return null;

  return (
    <section className="border-y border-primary/20 bg-primary/[0.07] py-5">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-10 gap-y-2 px-4 text-center text-sm font-medium text-foreground sm:px-6 lg:px-8">
        {items.map((item, index) => (
          <Fragment key={item.key}>
            {index > 0 ? (
              <span aria-hidden className="hidden h-4 w-px bg-border sm:inline" />
            ) : null}
            <span>
              <strong className="text-lg font-bold text-primary">
                {item.value.toLocaleString()}
              </strong>
              <span className="ml-1.5 text-muted-foreground">{item.label}</span>
            </span>
          </Fragment>
        ))}
      </div>
    </section>
  );
}
