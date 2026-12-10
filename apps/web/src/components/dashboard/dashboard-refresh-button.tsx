'use client';

import { RefreshCw } from 'lucide-react';

import { cn } from '@community-marketplace/ui';

interface DashboardRefreshButtonProps {
  onClick: () => void;
  refreshing?: boolean;
  disabled?: boolean;
  className?: string;
  /** Accessible name when the visible label is hidden on narrow layouts. */
  label?: string;
}

/** Explicit data refresh for operational lists (not a full page reload). */
export function DashboardRefreshButton({
  onClick,
  refreshing = false,
  disabled = false,
  className,
  label = 'Refresh',
}: DashboardRefreshButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || refreshing}
      aria-busy={refreshing}
      aria-label={refreshing ? 'Refreshing' : label}
      className={cn(
        'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-[hsl(var(--dashboard-sidebar-border))] bg-[hsl(var(--dashboard-topbar-bg))] px-3 py-2 text-sm font-medium text-[hsl(var(--dashboard-main-fg))] shadow-sm transition-all hover:border-[hsl(var(--dashboard-accent)/0.35)] hover:bg-[hsl(var(--dashboard-sidebar-active)/0.25)] hover:shadow disabled:cursor-not-allowed disabled:opacity-60',
        className,
      )}
    >
      <RefreshCw className={cn('h-4 w-4 shrink-0', refreshing && 'animate-spin')} aria-hidden />
      <span>{refreshing ? 'Refreshing…' : label}</span>
    </button>
  );
}
