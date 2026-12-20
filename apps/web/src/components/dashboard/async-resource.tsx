'use client';

import type { ReactNode } from 'react';

import { cn } from '@community-marketplace/ui';
import { Card, PageHeader } from '@community-marketplace/ui-dashboard';

import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { LoadingState } from '@/components/LoadingState';

interface DashboardPageShellProps {
  title: string;
  description?: string;
  loading?: boolean;
  error?: string | null;
  empty?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  /** Optional CTA for full-page empty states (e.g. browse listings). */
  emptyAction?: ReactNode;
  /**
   * When true, filters/tabs in children stay visible on empty results.
   * Use with inline `DashboardTableBody` empty states inside the page content.
   */
  emptyPreserveFilters?: boolean;
  children: ReactNode;
}

export function DashboardPageShell({
  title,
  description,
  loading,
  error,
  empty,
  emptyTitle = 'No data yet',
  emptyDescription,
  emptyAction,
  emptyPreserveFilters = false,
  children,
}: DashboardPageShellProps) {
  const showFullPageEmpty = Boolean(!loading && !error && empty && !emptyPreserveFilters);
  const showChildren = Boolean(!loading && !error && (!empty || emptyPreserveFilters));

  return (
    <>
      <PageHeader title={title} description={description} />
      {loading && <LoadingState />}
      {error && <ErrorState message={error} />}
      {showFullPageEmpty && (
        <Card>
          <EmptyState
            variant="dashboard"
            title={emptyTitle}
            description={emptyDescription}
            action={emptyAction}
          />
        </Card>
      )}
      {showChildren && children}
    </>
  );
}

interface KeyValueListProps {
  items: Array<{ label: string; value: ReactNode }>;
}

export function KeyValueList({ items }: KeyValueListProps) {
  return (
    <dl className="divide-y divide-[hsl(var(--dashboard-sidebar-border))]">
      {items.map((item) => (
        <div key={item.label} className="flex justify-between gap-4 py-3 text-sm">
          <dt className="text-[hsl(var(--dashboard-sidebar-muted))]">{item.label}</dt>
          <dd className="text-right font-medium text-[hsl(var(--dashboard-main-fg))]">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

interface DataTableProps {
  columns: string[];
  rows: Array<Array<ReactNode>>;
  /**
   * Last-resort horizontal overflow when a row cannot shrink further.
   * Actions stay on one desktop row; other columns truncate instead.
   */
  scrollable?: boolean;
  /** Per-column widths, e.g. `['20%', '40%', '80px']`. */
  columnWidths?: string[];
  /** Optional per-column cell classes (applied to header and body cells). */
  columnClassNames?: string[];
}

function isActionsColumn(label: string) {
  const normalized = label.trim().toLowerCase();
  return normalized === 'actions' || normalized === '';
}

export function DataTable({
  columns,
  rows,
  scrollable = false,
  columnWidths,
  columnClassNames,
}: DataTableProps) {
  return (
    <div className="rounded-lg border border-[hsl(var(--dashboard-sidebar-border))]">
      <div className="divide-y divide-[hsl(var(--dashboard-sidebar-border))] md:hidden">
        {rows.map((row, index) => (
          <div key={index} className="space-y-3 bg-card p-4">
            {columns.map((col, cellIndex) => {
              const cell = row[cellIndex];
              if (cell == null) return null;
              if (!col) {
                return (
                  <div key={cellIndex} className="min-w-0">
                    {cell}
                  </div>
                );
              }
              return (
                <div
                  key={cellIndex}
                  className={cn(
                    'min-w-0',
                    isActionsColumn(col) ? 'pt-1' : 'grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-3 gap-y-1',
                  )}
                >
                  <div className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--dashboard-sidebar-muted))]">
                    {col}
                  </div>
                  <div className="min-w-0 text-sm text-[hsl(var(--dashboard-main-fg))]">{cell}</div>
                </div>
              );
            })}
          </div>
        ))}
      </div>

      <div className={cn('hidden md:block', scrollable ? 'overflow-x-auto' : 'overflow-x-hidden')}>
        <table
          className={cn(
            'w-full divide-y divide-[hsl(var(--dashboard-sidebar-border))] text-sm',
            columnWidths && columnWidths.length > 0 ? 'table-fixed' : 'table-auto',
          )}
        >
          {columnWidths && columnWidths.length > 0 ? (
            <colgroup>
              {columnWidths.map((width, index) => (
                <col
                  key={`${width}-${index}`}
                  style={{
                    // Reserve enough room for a full desktop action row (5 icon buttons).
                    width: isActionsColumn(columns[index] ?? '') ? '17.5rem' : width,
                  }}
                />
              ))}
            </colgroup>
          ) : null}
          <thead className="bg-[hsl(var(--dashboard-sidebar-active)/0.35)]">
            <tr>
              {columns.map((col, index) => (
                <th
                  key={`${col}-${index}`}
                  className={cn(
                    'px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[hsl(var(--dashboard-sidebar-muted))]',
                    columnClassNames?.[index],
                    // Size to the action row after page-level classes so actions cannot be squeezed.
                    isActionsColumn(col) && 'w-px min-w-max whitespace-nowrap',
                  )}
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[hsl(var(--dashboard-sidebar-border))] bg-card">
            {rows.map((row, index) => (
              <tr key={index}>
                {row.map((cell, cellIndex) => {
                  const actionsCol = isActionsColumn(columns[cellIndex] ?? '');
                  return (
                    <td
                      key={cellIndex}
                      className={cn(
                        'px-4 py-3 align-top text-[hsl(var(--dashboard-main-fg))]',
                        !actionsCol && 'min-w-0 overflow-hidden',
                        columnClassNames?.[cellIndex],
                        actionsCol && 'w-px min-w-max whitespace-nowrap overflow-visible',
                      )}
                    >
                      {cell}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
