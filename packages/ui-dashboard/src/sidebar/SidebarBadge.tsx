import { cn } from '@community-marketplace/ui';

export function SidebarBadge({
  count,
  className,
}: {
  count?: number;
  className?: string;
}) {
  if (count == null || count <= 0) return null;
  const label = count > 99 ? '99+' : String(count);
  return (
    <span
      className={cn(
        'inline-flex min-w-[1.25rem] shrink-0 items-center justify-center rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-amber-950',
        className,
      )}
      aria-label={`${count} pending`}
    >
      {label}
    </span>
  );
}
