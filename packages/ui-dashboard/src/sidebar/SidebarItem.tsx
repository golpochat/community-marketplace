'use client';

import Link from 'next/link';

import { cn } from '@community-marketplace/ui';

import type { SidebarLinkItem } from './sidebar-config';
import { Icon } from '../ui/Icon';
import { Tooltip } from '../ui/Tooltip';
import { SidebarBadge } from './SidebarBadge';

export interface SidebarItemProps {
  item: SidebarLinkItem;
  isActive: boolean;
  collapsed?: boolean;
  onNavigate?: () => void;
}

export function SidebarItem({ item, isActive, collapsed = false, onNavigate }: SidebarItemProps) {
  const badgeCount = item.badge && item.badge > 0 ? item.badge : undefined;
  const collapsedLabel =
    badgeCount != null ? `${item.label} (${badgeCount} pending)` : item.label;

  const link = (
    <Link
      href={item.href}
      onClick={onNavigate}
      className={cn(
        'relative flex items-center rounded-lg text-sm font-medium transition-colors',
        'min-h-11',
        collapsed ? 'justify-center px-2 py-2.5' : 'gap-3 px-3 py-2.5',
        isActive
          ? 'border-l-[3px] border-[hsl(var(--dashboard-accent))] bg-[hsl(var(--dashboard-sidebar-active))] text-[hsl(var(--dashboard-sidebar-fg))]'
          : 'border-l-[3px] border-transparent text-[hsl(var(--dashboard-sidebar-muted))] hover:bg-[hsl(var(--dashboard-sidebar-active)/0.7)] hover:text-[hsl(var(--dashboard-sidebar-fg))]',
      )}
      aria-current={isActive ? 'page' : undefined}
      aria-label={collapsed ? collapsedLabel : undefined}
    >
      <Icon
        name={item.icon}
        className={cn(
          'shrink-0',
          isActive ? 'text-[hsl(var(--dashboard-accent))]' : 'text-[hsl(var(--dashboard-sidebar-muted))]',
        )}
      />
      {!collapsed ? (
        <>
          <span className="min-w-0 flex-1 truncate">{item.label}</span>
          <SidebarBadge count={badgeCount} />
        </>
      ) : badgeCount != null ? (
        <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-amber-400" aria-hidden />
      ) : null}
    </Link>
  );

  if (collapsed) {
    return (
      <Tooltip label={collapsedLabel} side="right" className="w-full">
        {link}
      </Tooltip>
    );
  }

  return link;
}
