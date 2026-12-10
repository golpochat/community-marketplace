'use client';

import Link from 'next/link';

import { SELLER_VERIFICATION_MESSAGES } from '@community-marketplace/types';

import { DismissibleOverlay } from '@/components/shared/dismissible-overlay';
import { SELLER_ROUTES } from '@/lib/seller-routes';

export interface VerificationModalProps {
  open: boolean;
  title?: string;
  message?: string;
  /** When false, the modal cannot be closed without verifying (hard stop). */
  dismissible?: boolean;
  onClose?: () => void;
}

export function VerificationModal({
  open,
  title = 'Verification required',
  message = SELLER_VERIFICATION_MESSAGES.BLOCK_VERIFICATION_REQUIRED,
  dismissible = true,
  onClose,
}: VerificationModalProps) {
  const close = onClose ?? (() => undefined);

  return (
    <DismissibleOverlay
      open={open}
      onClose={close}
      dismissible={dismissible && !!onClose}
      scrimClassName="bg-black/40"
      panelClassName="max-w-md"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="verification-modal-title"
        className="w-full rounded-xl bg-[hsl(var(--dashboard-topbar-bg))] p-6 shadow-xl"
      >
        <h2
          id="verification-modal-title"
          className="text-lg font-semibold text-[hsl(var(--dashboard-main-fg))]"
        >
          {title}
        </h2>
        <p className="mt-2 text-sm text-[hsl(var(--dashboard-sidebar-muted))]">{message}</p>
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          {dismissible && onClose ? (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-11 items-center rounded-lg border border-[hsl(var(--dashboard-sidebar-border))] px-4 text-sm font-medium text-[hsl(var(--dashboard-main-fg))] hover:bg-[hsl(var(--dashboard-sidebar-active)/0.35)]"
            >
              Close
            </button>
          ) : null}
          <Link
            href={SELLER_ROUTES.verification}
            className="inline-flex min-h-11 items-center rounded-lg bg-[hsl(var(--dashboard-accent))] px-4 text-sm font-medium text-white hover:opacity-90"
          >
            Verify Now
          </Link>
        </div>
      </div>
    </DismissibleOverlay>
  );
}
