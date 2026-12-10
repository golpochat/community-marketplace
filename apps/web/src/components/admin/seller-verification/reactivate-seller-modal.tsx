'use client';

import { DismissibleOverlay } from '@/components/shared/dismissible-overlay';
import { useState } from 'react';

interface ReactivateSellerModalProps {
  open: boolean;
  sellerName: string;
  loading?: boolean;
  onSubmit: (payload: { reason: string }) => void;
  onClose: () => void;
}

export function ReactivateSellerModal({
  open,
  sellerName,
  loading = false,
  onSubmit,
  onClose,
}: ReactivateSellerModalProps) {
  const [reason, setReason] = useState('');

  if (!open) return null;

  return (
    <DismissibleOverlay open={open} onClose={onClose} className="z-[60]" scrimClassName="bg-black/50">
      <div className="w-full max-w-lg rounded-xl bg-[hsl(var(--dashboard-topbar-bg))] p-6 shadow-xl">
        <h3 className="text-lg font-semibold text-[hsl(var(--dashboard-main-fg))]">Reactivate Seller – {sellerName}</h3>
        <p className="mt-2 text-sm text-[hsl(var(--dashboard-sidebar-muted))]">
          Restores listing and messaging access. Status returns to verified or unverified based on
          the seller&apos;s state before suspension.
        </p>
        <div className="mt-4">
          <label htmlFor="reactivate-reason" className="mb-1 block text-sm font-medium text-[hsl(var(--dashboard-main-fg))]">
            Reason
          </label>
          <textarea
            id="reactivate-reason"
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full rounded-lg border border-[hsl(var(--dashboard-sidebar-border))] px-3 py-2 text-sm"
            placeholder="Explain why this seller is being reactivated"
          />
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-lg border border-[hsl(var(--dashboard-sidebar-border))] px-4 py-2 text-sm font-medium text-[hsl(var(--dashboard-main-fg))] hover:bg-[hsl(var(--dashboard-sidebar-active)/0.35)]"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={loading || !reason.trim()}
            onClick={() => onSubmit({ reason: reason.trim() })}
            className="rounded-lg bg-[hsl(var(--dashboard-accent))] px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
          >
            {loading ? 'Reactivating…' : 'Reactivate seller'}
          </button>
        </div>
      </div>
    </DismissibleOverlay>
  );
}
