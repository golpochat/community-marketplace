import type { ListingStatus } from '@community-marketplace/types';
import { cn } from '@community-marketplace/ui';

const STATUS_CONFIG: Record<
  ListingStatus,
  { label: string; pillClass: string; dotClass: string }
> = {
  draft: {
    label: 'Draft · not listed',
    pillClass: 'bg-amber-100 text-amber-950',
    dotClass: 'bg-amber-500',
  },
  pending_review: {
    label: 'In review',
    pillClass: 'bg-sky-100 text-sky-900',
    dotClass: 'bg-sky-500',
  },
  active: {
    label: 'Live',
    pillClass: 'bg-emerald-100 text-emerald-900',
    dotClass: 'bg-emerald-500',
  },
  reserved: {
    label: 'Reserved',
    pillClass: 'bg-indigo-100 text-indigo-900',
    dotClass: 'bg-indigo-500',
  },
  paused: {
    label: 'Paused',
    pillClass: 'bg-sky-100 text-sky-900',
    dotClass: 'bg-sky-500',
  },
  expired: {
    label: 'Expired',
    pillClass: 'bg-orange-100 text-orange-900',
    dotClass: 'bg-orange-500',
  },
  sold: {
    label: 'Sold',
    pillClass: 'bg-stone-100 text-stone-700',
    dotClass: 'bg-stone-500',
  },
  ended: {
    label: 'Ended',
    pillClass: 'bg-stone-100 text-stone-600',
    dotClass: 'bg-stone-400',
  },
  removed: {
    label: 'Removed',
    pillClass: 'bg-red-100 text-red-800',
    dotClass: 'bg-red-500',
  },
  rejected: {
    label: 'Rejected',
    pillClass: 'bg-red-100 text-red-800',
    dotClass: 'bg-red-400',
  },
  flagged: {
    label: 'Flagged',
    pillClass: 'bg-orange-100 text-orange-900',
    dotClass: 'bg-orange-500',
  },
  under_investigation: {
    label: 'Under investigation',
    pillClass: 'bg-purple-100 text-purple-900',
    dotClass: 'bg-purple-500',
  },
  suspended_seller: {
    label: 'Seller suspended',
    pillClass: 'bg-rose-100 text-rose-900',
    dotClass: 'bg-rose-600',
  },
};

export interface ListingStatusBadgeProps {
  status: ListingStatus;
  className?: string;
}

export function ListingStatusBadge({ status, className }: ListingStatusBadgeProps) {
  const config = STATUS_CONFIG[status];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium',
        config.pillClass,
        className,
      )}
    >
      <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', config.dotClass)} aria-hidden />
      {config.label}
    </span>
  );
}

export function formatExpiresIn(expiresAt?: string): string | null {
  if (!expiresAt) return null;
  const days = Math.ceil((new Date(expiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  if (days < 0) return 'Expired';
  if (days === 0) return 'Expires today';
  if (days === 1) return 'Expires in 1 day';
  return `Expires in ${days} days`;
}

export function formatExpiredAgo(expiresAt?: string): string | null {
  if (!expiresAt) return null;
  const days = Math.ceil((Date.now() - new Date(expiresAt).getTime()) / (1000 * 60 * 60 * 24));
  if (days <= 0) return 'Expired today';
  if (days === 1) return 'Expired 1 day ago';
  return `Expired ${days} days ago`;
}
