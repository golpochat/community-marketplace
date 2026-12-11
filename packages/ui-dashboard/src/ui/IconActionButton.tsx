import Link from 'next/link';

import { cn } from '@community-marketplace/ui';

import { Icon, type DashboardIconName } from './Icon';
import { Tooltip } from './Tooltip';

export interface IconActionButtonProps {
  icon: DashboardIconName;
  /** Accessible name + tooltip (full phrase). */
  label: string;
  /** Optional short caption shown under the icon (mobile / touch). */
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
    'border-transparent text-[hsl(var(--dashboard-accent))] hover:bg-[hsl(var(--dashboard-accent)/0.1)]',
  danger:
    'border-transparent text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40',
} as const;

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
  const withCaption = Boolean(caption);
  const buttonClassName = cn(
    'inline-flex items-center justify-center rounded-md transition-colors',
    withCaption
      ? 'h-auto min-h-11 w-full min-w-[4.5rem] flex-col gap-0.5 px-1 py-1.5'
      : 'h-11 w-11',
    'disabled:cursor-not-allowed disabled:opacity-50',
    VARIANT_CLASSES[variant],
    className,
  );

  const inner = (
    <>
      <Icon name={icon} size={16} />
      {caption ? (
        <span className="max-w-full truncate text-center text-[10px] font-medium leading-tight text-current">
          {caption}
        </span>
      ) : null}
    </>
  );

  const content = href ? (
    <Link href={href} className={buttonClassName} aria-label={label} title={label}>
      {inner}
    </Link>
  ) : (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={buttonClassName}
      aria-label={label}
      title={label}
    >
      {inner}
    </button>
  );

  // Captioned controls already show meaning; skip hover-only tooltip on touch-friendly UI.
  if (withCaption) return content;
  return <Tooltip label={label}>{content}</Tooltip>;
}

export function IconActionGroup({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn('flex flex-wrap items-center gap-1', className)}>{children}</div>;
}
