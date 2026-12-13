import type { ReactNode } from 'react';

/** Primary table cell: title + muted meta, optional leading media. */
export function TableIdentityCell({
  title,
  meta,
  leading,
}: {
  title: ReactNode;
  meta?: ReactNode;
  leading?: ReactNode;
}) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      {leading ? <div className="shrink-0">{leading}</div> : null}
      <div className="min-w-0">
        <div className="font-medium text-[hsl(var(--dashboard-main-fg))]">{title}</div>
        {meta ? (
          <div className="mt-0.5 text-xs text-[hsl(var(--dashboard-sidebar-muted))]">{meta}</div>
        ) : null}
      </div>
    </div>
  );
}
