'use client';

import { createPortal } from 'react-dom';
import type { ReactNode } from 'react';

import { cn } from '@community-marketplace/ui';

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
  scrimClassName?: string;
  panelClassName?: string;
  /** Accessible name for the backdrop close control. */
  closeLabel?: string;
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
  scrimClassName = 'bg-black/40',
  panelClassName,
  closeLabel = 'Close dialog',
}: DismissibleOverlayProps) {
  useDismissibleOverlay({ open, onClose, enabled: dismissible });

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
        className ?? 'z-[60]',
      )}
    >
      <button
        type="button"
        className={cn('absolute inset-0 backdrop-blur-[1px]', scrimClassName)}
        aria-label={closeLabel}
        onClick={close}
        disabled={!dismissible}
      />
      <div
        className={cn('relative z-10 w-full', panelClassName)}
        onMouseDown={onPanelPointerDown}
        onTouchStart={onPanelPointerDown}
      >
        {children}
      </div>
    </div>,
    document.body,
  );
}
