'use client';

import { useEffect, useState } from 'react';

import type { Payment } from '@community-marketplace/types';
import { formatCurrency } from '@community-marketplace/utils';
import { Dialog } from '@community-marketplace/ui';

const REFUND_REASON_PRESETS = [
  'Item not received',
  'Item not as described',
  'Item arrived damaged',
  'Wrong item received',
  'Seller cancelled or no-show',
  'Changed my mind',
  'Other',
] as const;

type RefundReasonPreset = (typeof REFUND_REASON_PRESETS)[number];

function composeRefundReason(preset: RefundReasonPreset, detail: string): string {
  const trimmed = detail.trim();
  if (!trimmed) return preset;
  return `${preset}: ${trimmed}`;
}

interface RefundRequestDialogProps {
  open: boolean;
  payment: Payment | null;
  loading?: boolean;
  onConfirm: (reason?: string) => void;
  onClose: () => void;
}

export function RefundRequestDialog({
  open,
  payment,
  loading = false,
  onConfirm,
  onClose,
}: RefundRequestDialogProps) {
  const [preset, setPreset] = useState<RefundReasonPreset | ''>('');
  const [detail, setDetail] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setPreset('');
      setDetail('');
      setError(null);
    }
  }, [open, payment?.id]);

  const isOther = preset === 'Other';
  const trimmedDetail = detail.trim();
  const detailValid = !isOther || trimmedDetail.length >= 3;
  const canSubmit = Boolean(payment && preset && detailValid);
  const composed = preset ? composeRefundReason(preset, trimmedDetail) : '';

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      title="Request a refund"
      description={
        payment
          ? `Request a full refund of ${formatCurrency(payment.amount, payment.currency)}. An admin will review your request before any money is returned.`
          : undefined
      }
      confirmLabel="Submit request"
      confirmLoading={loading}
      confirmDisabled={!canSubmit}
      closeOnConfirm={false}
      onConfirm={() => {
        if (!canSubmit || !preset) {
          setError(
            isOther
              ? 'Please select a reason and add at least 3 characters of detail.'
              : 'Please select a reason for your refund request.',
          );
          return;
        }
        setError(null);
        onConfirm(composed);
      }}
    >
      <div className="space-y-4">
        <label className="block text-sm font-medium text-[hsl(var(--dashboard-main-fg))]">
          Reason
          <span className="text-destructive"> *</span>
          <select
            value={preset}
            onChange={(e) => {
              setPreset(e.target.value as RefundReasonPreset | '');
              setError(null);
            }}
            className="mt-2 w-full rounded-lg border border-[hsl(var(--dashboard-sidebar-border))] bg-[hsl(var(--dashboard-main-bg))] px-3 py-2 text-sm text-[hsl(var(--dashboard-main-fg))]"
          >
            <option value="" disabled>
              Select a reason…
            </option>
            {REFUND_REASON_PRESETS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-sm font-medium text-[hsl(var(--dashboard-main-fg))]">
          More detail
          {isOther ? <span className="text-destructive"> *</span> : null}
          <textarea
            value={detail}
            onChange={(e) => {
              setDetail(e.target.value);
              setError(null);
            }}
            rows={4}
            maxLength={500}
            placeholder={
              isOther
                ? 'Describe why you need a refund…'
                : 'Optional — add anything that helps us review this faster…'
            }
            className="mt-2 w-full rounded-lg border border-[hsl(var(--dashboard-sidebar-border))] bg-[hsl(var(--dashboard-main-bg))] px-3 py-2 text-sm text-[hsl(var(--dashboard-main-fg))]"
          />
        </label>

        <p className="text-xs text-[hsl(var(--dashboard-sidebar-muted))]">
          {trimmedDetail.length}/500 characters
          {isOther && trimmedDetail.length > 0 && trimmedDetail.length < 3
            ? ' · at least 3 characters required for Other'
            : ''}
        </p>

        {error ? <p className="text-sm text-destructive">{error}</p> : null}
      </div>
    </Dialog>
  );
}
