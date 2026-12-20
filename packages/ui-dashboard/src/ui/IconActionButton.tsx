'use client';

import Link from 'next/link';
import { createContext, useContext, type ReactNode } from 'react';

import { cn } from '@community-marketplace/ui';

import { Icon, type DashboardIconName } from './Icon';
import { shortActionCaption } from './short-action-caption';
import { Tooltip } from './Tooltip';

export interface IconActionButtonProps {
  icon: DashboardIconName;
  /** Accessible name + tooltip (full phrase). */
  label: string;
  /** Optional short caption shown under the icon on smaller screens. */
  caption?: string;
  onClick?: () => void;
  disabled?: boolean;
  variant?: 'default' | 'accent' | 'danger';
  href?: string;
  type?: 'button' | 'submit';
  className?: string;
}

const VARIANT_CLASSES = {
  default:
    'border border-[hsl(var(--dashboard-sidebar-border))] text-[hsl(var(--dashboard-sidebar-muted))] hover:bg-[hsl(var(--dashboard-sidebar-active)/0.5)] hover:text-[hsl(var(--dashboard-main-fg))]',
  accent:
    'border border-[hsl(var(--dashboard-accent)/0.45)] text-[hsl(var(--dashboard-accent))] hover:bg-[hsl(var(--dashboard-accent)/0.1)]',
  danger:
    'border border-red-200 text-red-600 hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950/40',
} as const;

const IconActionCaptionContext = createContext(true);

export function IconActionButton({
  icon,
  label,
  caption,
  onClick,
  disabled = false,
  variant = 'default',
  href,
  type = 'button',
  className,
}: IconActionButtonProps) {
  const groupCaptions = useContext(IconActionCaptionContext);
  const shownCaption = caption ?? (groupCaptions ? shortActionCaption(label) : undefined);
  const withCaption = Boolean(shownCaption);
  const buttonClassName = cn(
    'inline-flex shrink-0 items-center justify-center rounded-md transition-colors',
    withCaption
      ? 'h-auto min-h-11 min-w-[4.25rem] max-w-[5.5rem] flex-col gap-0.5 px-1 py-1.5 md:h-11 md:w-11 md:min-w-[2.75rem] md:max-w-[2.75rem] md:flex-row md:gap-0 md:p-0'
      : 'h-11 w-11',
    'disabled:cursor-not-allowed disabled:opacity-50',
    VARIANT_CLASSES[variant],
    className,
  );

  const inner = (
    <>
      <Icon name={icon} size={16} />
      {shownCaption ? (
        <span className="max-w-full truncate text-center text-[10px] font-medium leading-tight text-current md:hidden">
          {shownCaption}
        </span>
      ) : null}
    </>
  );

  const content = href ? (
    <Link href={href} className={buttonClassName} aria-label={label}>
      {inner}
    </Link>
  ) : (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={buttonClassName}
      aria-label={label}
    >
      {inner}
    </button>
  );

  return <Tooltip label={label}>{content}</Tooltip>;
}

export function IconActionGroup({
  children,
  className,
  captions = true,
}: {
  children: ReactNode;
  className?: string;
  /** When false, icons stay 44×44 with hover tooltips only. Default: captions under icons below md. */
  captions?: boolean;
}) {
  return (
    <IconActionCaptionContext.Provider value={captions}>
      <div
        className={cn(
          // One horizontal row in table cells; wrap only on narrow card layouts.
          'inline-flex max-w-full flex-wrap items-end gap-1 md:flex-nowrap md:items-center',
          className,
        )}
      >
        {children}
      </div>
    </IconActionCaptionContext.Provider>
  );
}
