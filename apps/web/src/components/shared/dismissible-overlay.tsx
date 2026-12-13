'use client';

import { createPortal } from 'react-dom';
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';

import {
  cn,
  MODAL_LAYER_CLASS,
  MODAL_LAYER_ELEVATED_CLASS,
  MODAL_SCRIM_CLASS,
} from '@community-marketplace/ui';

import {
  dismissOverlayFocus,
  useDismissibleOverlay,
} from '@/hooks/use-dismissible-overlay';

interface DismissibleOverlayProps {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  /** When false, backdrop / Escape do not close (hard gate). */
  dismissible?: boolean;
  className?: string;
  /** Defaults to shared modal scrim (`bg-black/50`). */
  scrimClassName?: string;
  panelClassName?: string;
  /** Sit above an already-open modal (confirms, nested pickers). */
  elevated?: boolean;
  /** Accessible name for the backdrop close control. */
  closeLabel?: string;
}

/** Fallbacks so portaled panels stay opaque when outside [data-dashboard-role]. */
const DASHBOARD_VAR_FALLBACKS: CSSProperties = {
  // HSL components without hsl() — matches packages/ui-dashboard themes
  ['--dashboard-topbar-bg' as string]: '0 0% 100%',
  ['--dashboard-topbar-fg' as string]: '0 0% 10%',
  ['--dashboard-main-bg' as string]: '0 0% 98%',
  ['--dashboard-main-fg' as string]: '0 0% 10%',
  ['--dashboard-sidebar-border' as string]: '160 20% 88%',
  ['--dashboard-sidebar-muted' as string]: '215 16% 40%',
  ['--dashboard-sidebar-active' as string]: '160 45% 89%',
  ['--dashboard-accent' as string]: '160 84% 36%',
};

function readDashboardPortalAttrs(): Record<string, string> {
  if (typeof document === 'undefined') return {};
  const host = document.querySelector<HTMLElement>(
    '[data-dashboard-role], [data-dashboard-theme]',
  );
  if (!host) return {};
  const attrs: Record<string, string> = {};
  const role = host.getAttribute('data-dashboard-role');
  const theme = host.getAttribute('data-dashboard-theme');
  if (role) attrs['data-dashboard-role'] = role;
  if (theme) attrs['data-dashboard-theme'] = theme;
  return attrs;
}

/**
 * Centred modal shell: backdrop click, Escape, scroll lock, and focus blur
 * so mobile keyboards / native selects collapse when dismissing.
 */
export function DismissibleOverlay({
  open,
  onClose,
  children,
  dismissible = true,
  className,
  scrimClassName = MODAL_SCRIM_CLASS,
  panelClassName,
  elevated = false,
  closeLabel = 'Close dialog',
}: DismissibleOverlayProps) {
  useDismissibleOverlay({ open, onClose, enabled: dismissible });
  const [dashboardAttrs, setDashboardAttrs] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    setDashboardAttrs(readDashboardPortalAttrs());
  }, [open]);

  if (!open || typeof document === 'undefined') return null;

  const close = () => {
    if (!dismissible) return;
    dismissOverlayFocus();
    onClose();
  };

  const onPanelPointerDown = (event: { target: EventTarget | null }) => {
    const target = event.target as HTMLElement | null;
    if (!target) return;
    if (target.closest('select, input, textarea, button, a, label, [role="button"]')) {
      return;
    }
    dismissOverlayFocus();
  };

  return createPortal(
    <div
      className={cn(
        'fixed inset-0 flex items-center justify-center p-4',
        className,
        elevated ? MODAL_LAYER_ELEVATED_CLASS : MODAL_LAYER_CLASS,
      )}
      style={DASHBOARD_VAR_FALLBACKS}
      {...dashboardAttrs}
    >
      <button
        type="button"
        className={cn('absolute inset-0 backdrop-blur-[1px]', scrimClassName)}
        aria-label={closeLabel}
        onClick={close}
        disabled={!dismissible}
      />
      <div
        className={cn('relative z-10 mx-auto flex w-full justify-center', panelClassName)}
        onMouseDown={onPanelPointerDown}
        onTouchStart={onPanelPointerDown}
      >
        {children}
      </div>
    </div>,
    document.body,
  );
}
