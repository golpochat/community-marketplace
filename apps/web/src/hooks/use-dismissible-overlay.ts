'use client';

import { useEffect } from 'react';

import { subscribeOverlayEscape } from '@community-marketplace/ui';

interface UseDismissibleOverlayOptions {
  open: boolean;
  onClose: () => void;
  /** When false, Escape and body-scroll lock still apply only if open; caller should disable dismiss actions. */
  enabled?: boolean;
  /** Lock document scroll while open. Default true. */
  lockScroll?: boolean;
}

function blurActiveElement() {
  const active = document.activeElement;
  if (active instanceof HTMLElement) {
    active.blur();
  }
}

/**
 * Shared overlay dismiss behaviour: Escape closes, optional scroll lock,
 * and blurs focused inputs/selects so mobile keyboards collapse.
 */
export function useDismissibleOverlay({
  open,
  onClose,
  enabled = true,
  lockScroll = true,
}: UseDismissibleOverlayOptions) {
  useEffect(() => {
    if (!open || !enabled) return;

    return subscribeOverlayEscape(() => {
      blurActiveElement();
      onClose();
    });
  }, [open, enabled, onClose]);

  useEffect(() => {
    if (!open || !lockScroll) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open, lockScroll]);
}

export function dismissOverlayFocus() {
  blurActiveElement();
}
