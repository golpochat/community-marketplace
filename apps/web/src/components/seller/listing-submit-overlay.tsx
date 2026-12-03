'use client';

import { createPortal } from 'react-dom';

import { Logo } from '@/components/brand/logo';

interface ListingSubmitOverlayProps {
  open: boolean;
  status?: string | null;
}

export function ListingSubmitOverlay({ open, status }: ListingSubmitOverlayProps) {
  if (!open || typeof document === 'undefined') return null;

  const label = status?.trim() || 'Saving your listing…';

  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-[hsl(var(--brand-primary-dark))]/55 px-6 backdrop-blur-[2px]"
      role="alertdialog"
      aria-modal="true"
      aria-busy="true"
      aria-live="polite"
      aria-labelledby="listing-submit-overlay-title"
    >
      <div className="w-full max-w-sm rounded-2xl border border-white/20 bg-card p-8 text-center shadow-xl">
        <div className="mx-auto flex justify-center">
          <Logo size="icon" variant="icon" linked={false} />
        </div>
        <div
          className="mx-auto mt-5 h-9 w-9 animate-spin rounded-full border-2 border-[hsl(var(--brand-primary))] border-t-transparent"
          aria-hidden
        />
        <p
          id="listing-submit-overlay-title"
          className="mt-5 text-base font-semibold text-foreground"
        >
          {label}
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          Please keep this tab open until we finish.
        </p>
      </div>
    </div>,
    document.body,
  );
}
