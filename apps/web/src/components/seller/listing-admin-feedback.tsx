'use client';

import { useEffect, useId, useState } from 'react';
import { X } from 'lucide-react';

import type { Listing } from '@community-marketplace/types';
import { Button, cn } from '@community-marketplace/ui';

import { DismissibleOverlay } from '@/components/shared/dismissible-overlay';

export type ListingAdminFeedback = {
  kind: 'changes' | 'rejected' | 'removed';
  title: string;
  chipLabel: string;
  message: string;
};

/** Admin / moderation messages that should not sit as raw paragraphs in the table. */
export function getListingAdminFeedback(listing: Listing): ListingAdminFeedback | null {
  if (listing.status === 'rejected' && listing.rejectionReason?.trim()) {
    return {
      kind: 'rejected',
      title: 'Listing rejected',
      chipLabel: 'See reason',
      message: listing.rejectionReason.trim(),
    };
  }
  if (listing.status === 'removed' && listing.removalReason?.trim()) {
    return {
      kind: 'removed',
      title: 'Listing removed',
      chipLabel: 'See reason',
      message: listing.removalReason.trim(),
    };
  }
  if (
    (listing.status === 'pending_review' ||
      listing.status === 'flagged' ||
      listing.status === 'under_investigation') &&
    listing.moderationNotes?.trim()
  ) {
    const message = listing.moderationNotes.trim();
    const automatedHold = /^fraud risk score/i.test(message);
    return {
      kind: 'changes',
      title: automatedHold ? 'Held for admin review' : 'Changes requested',
      chipLabel: automatedHold ? 'In review' : 'Changes needed',
      message,
    };
  }
  return null;
}

function feedbackStorageKey(listingId: string, message: string): string {
  let hash = 0;
  for (let i = 0; i < message.length; i += 1) {
    hash = (hash * 31 + message.charCodeAt(i)) | 0;
  }
  return `cm-listing-admin-feedback:${listingId}:${hash}`;
}

export function isListingAdminFeedbackSeen(listingId: string, message: string): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return sessionStorage.getItem(feedbackStorageKey(listingId, message)) === '1';
  } catch {
    return true;
  }
}

function markListingAdminFeedbackSeen(listingId: string, message: string): void {
  try {
    sessionStorage.setItem(feedbackStorageKey(listingId, message), '1');
  } catch {
    // private mode / quota
  }
}

/** Mobile + desktop both mount; only one chip may auto-open per page view. */
let autoOpenClaimedThisLoad = false;

const CHIP_TONES = {
  changes:
    'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-100',
  rejected:
    'border-red-300 bg-red-50 text-red-800 hover:bg-red-100 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200',
  removed:
    'border-red-300 bg-red-50 text-red-800 hover:bg-red-100 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200',
} as const;

interface ListingAdminFeedbackChipProps {
  listing: Listing;
  /** When true, open once on mount if this note has not been dismissed. */
  autoOpen?: boolean;
  className?: string;
}

/**
 * Chip that opens a closable sheet/modal with the admin message.
 * Auto-opens at most once per listing+note (sessionStorage) when autoOpen is set.
 */
export function ListingAdminFeedbackChip({
  listing,
  autoOpen = false,
  className,
}: ListingAdminFeedbackChipProps) {
  const feedback = getListingAdminFeedback(listing);
  const [open, setOpen] = useState(false);
  const titleId = useId();

  useEffect(() => {
    if (!feedback || !autoOpen) return;
    if (isListingAdminFeedbackSeen(listing.id, feedback.message)) return;
    if (autoOpenClaimedThisLoad) return;
    autoOpenClaimedThisLoad = true;
    setOpen(true);
  }, [autoOpen, feedback, listing.id]);

  if (!feedback) return null;

  const close = () => {
    markListingAdminFeedbackSeen(listing.id, feedback.message);
    setOpen(false);
  };

  return (
    <>
      <button
        type="button"
        className={cn(
          'mt-1 inline-flex max-w-full items-center rounded-full border px-2.5 py-1 text-left text-xs font-medium transition-colors',
          CHIP_TONES[feedback.kind],
          className,
        )}
        onClick={() => setOpen(true)}
      >
        <span className="truncate">{feedback.chipLabel}</span>
      </button>

      <DismissibleOverlay
        open={open}
        onClose={close}
        className="z-[70] max-sm:items-end max-sm:p-0 sm:items-center sm:p-4"
        panelClassName="mx-auto w-full max-w-lg"
        closeLabel="Close message"
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          className={cn(
            'flex max-h-[85vh] w-full flex-col border border-[hsl(var(--dashboard-sidebar-border))] bg-[hsl(var(--dashboard-topbar-bg))] shadow-lg',
            'rounded-t-2xl sm:rounded-xl',
          )}
        >
          <div className="flex items-start justify-between gap-3 border-b border-[hsl(var(--dashboard-sidebar-border))] px-4 py-3">
            <div className="min-w-0">
              <h2
                id={titleId}
                className="text-base font-semibold text-[hsl(var(--dashboard-main-fg))]"
              >
                {feedback.title}
              </h2>
              <p className="mt-0.5 line-clamp-2 text-sm text-[hsl(var(--dashboard-sidebar-muted))]">
                {listing.title}
              </p>
            </div>
            <button
              type="button"
              onClick={close}
              className="rounded-lg p-1.5 text-[hsl(var(--dashboard-sidebar-muted))] transition-colors hover:bg-[hsl(var(--dashboard-sidebar-active)/0.5)] hover:text-[hsl(var(--dashboard-main-fg))]"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="overflow-y-auto px-4 py-4">
            <p className="whitespace-pre-wrap text-sm text-[hsl(var(--dashboard-main-fg))]">
              {feedback.message}
            </p>
          </div>
          <div className="border-t border-[hsl(var(--dashboard-sidebar-border))] px-4 py-3">
            <Button type="button" className="w-full sm:w-auto" onClick={close}>
              Got it
            </Button>
          </div>
        </div>
      </DismissibleOverlay>
    </>
  );
}
