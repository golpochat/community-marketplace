'use client';

import type { PlatformUsageSnapshot } from '@community-marketplace/types';
import { emptyPlatformUsageSnapshot, formatBytes } from '@community-marketplace/utils';

import { StatCard } from './stat-card';

interface PlatformUsageSectionProps {
  usage?: PlatformUsageSnapshot | null;
}

export function PlatformUsageSection({ usage }: PlatformUsageSectionProps) {
  const resolved = usage ?? emptyPlatformUsageSnapshot();
  const emailTotal7d = resolved.emailNotifications7d + resolved.outreachSent7d;
  const emailTotal30d = resolved.emailNotifications30d + resolved.outreachSent30d;
  const topPrefixes = [...resolved.storageByPrefix]
    .sort((a, b) => b.bytes - a.bytes)
    .slice(0, 4);

  return (
    <section>
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-[hsl(var(--dashboard-sidebar-muted))]">
        Platform usage (approx)
      </h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Emails (7 days)" value={String(emailTotal7d)} />
        <StatCard label="Emails (30 days)" value={String(emailTotal30d)} />
        <StatCard
          label="Object storage"
          value={formatBytes(resolved.storageTotalBytes)}
        />
        <StatCard
          label="Stored objects"
          value={String(resolved.storageTotalObjects)}
        />
      </div>
      <p className="mt-2 text-xs text-[hsl(var(--dashboard-sidebar-muted))]">
        Emails = notification emails + seller outreach sends (not full Brevo billing). Storage
        totals are prefix estimates
        {resolved.storageConfigured ? ' from R2' : ' from local upload disk'}
        {topPrefixes.length > 0
          ? ` — top: ${topPrefixes
              .map((row) => `${row.prefix} ${formatBytes(row.bytes)}`)
              .join(', ')}`
          : ''}
        . Single upload cap is 2MB.
      </p>
    </section>
  );
}
