'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

import { DISPUTE_REASONS, DISPUTE_REASON_LABELS } from '@community-marketplace/types';
import type { DisputeReason, Payment } from '@community-marketplace/types';
import { formatCurrency } from '@community-marketplace/utils';
import { Select } from '@community-marketplace/ui';
import { Card } from '@community-marketplace/ui-dashboard';

import { disputesService } from '@/services/disputes.service';
import { paymentsService } from '@/services/payments.service';

export function CreateDisputeForm({
  listingId,
  paymentId,
  redirectTo = '/account/disputes',
}: {
  listingId: string;
  paymentId?: string;
  redirectTo?: string;
}) {
  const router = useRouter();
  const [reason, setReason] = useState<DisputeReason>('item_not_as_described');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [payment, setPayment] = useState<Payment | null>(null);
  const [paymentLoading, setPaymentLoading] = useState(Boolean(paymentId));
  const [paymentError, setPaymentError] = useState<string | null>(null);

  useEffect(() => {
    if (!paymentId) {
      setPayment(null);
      setPaymentLoading(false);
      setPaymentError(null);
      return;
    }

    let cancelled = false;
    setPaymentLoading(true);
    setPaymentError(null);
    void paymentsService
      .getBuyerPayment(paymentId)
      .then((row) => {
        if (cancelled) return;
        setPayment(row);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setPayment(null);
        setPaymentError(
          err instanceof Error ? err.message : 'Could not load the purchase for this dispute.',
        );
      })
      .finally(() => {
        if (!cancelled) setPaymentLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [paymentId]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const dispute = await disputesService.create({
        listingId,
        paymentId,
        reason,
        description: description.trim(),
      });
      router.push(`${redirectTo}/${dispute.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to open dispute');
    } finally {
      setSubmitting(false);
    }
  }

  const listingTitle = payment?.listingTitle;
  const subjectListingId = payment?.listingId ?? listingId;

  return (
    <Card title="Open a dispute">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error ? <p className="text-sm text-destructive">{error}</p> : null}

        <div className="rounded-lg border border-[hsl(var(--dashboard-sidebar-border))] bg-[hsl(var(--dashboard-main-bg))] px-3 py-3">
          <p className="text-xs font-medium uppercase tracking-wide text-[hsl(var(--dashboard-sidebar-muted))]">
            You are disputing
          </p>
          {paymentLoading ? (
            <p className="mt-2 text-sm text-[hsl(var(--dashboard-sidebar-muted))]">
              Loading purchase details…
            </p>
          ) : payment ? (
            <div className="mt-2 space-y-1 text-sm text-[hsl(var(--dashboard-main-fg))]">
              <p className="font-medium">
                {listingTitle ?? 'Listing'}{' '}
                <Link
                  href={`/listings/${subjectListingId}`}
                  className="text-[hsl(var(--dashboard-accent))] underline-offset-2 hover:underline"
                >
                  View listing
                </Link>
              </p>
              <p>
                Amount paid:{' '}
                <span className="font-medium">
                  {formatCurrency(payment.amount, payment.currency)}
                </span>
              </p>
              <p className="capitalize text-[hsl(var(--dashboard-sidebar-muted))]">
                Payment {payment.status}
                {payment.receiptNumber ? ` · ${payment.receiptNumber}` : ` · ${payment.id.slice(0, 8)}`}
              </p>
            </div>
          ) : (
            <div className="mt-2 space-y-1 text-sm text-[hsl(var(--dashboard-main-fg))]">
              <p className="font-medium">
                Listing{' '}
                <Link
                  href={`/listings/${listingId}`}
                  className="text-[hsl(var(--dashboard-accent))] underline-offset-2 hover:underline"
                >
                  View listing
                </Link>
              </p>
              <p className="text-xs text-[hsl(var(--dashboard-sidebar-muted))]">
                Listing ID: {listingId}
              </p>
              {paymentError ? (
                <p className="text-sm text-destructive">{paymentError}</p>
              ) : !paymentId ? (
                <p className="text-xs text-[hsl(var(--dashboard-sidebar-muted))]">
                  No payment was linked. Open this form from Purchase history after a successful
                  card payment when you can.
                </p>
              ) : null}
            </div>
          )}
        </div>

        <div>
          <label
            htmlFor="dispute-reason"
            className="mb-1 block text-sm font-medium text-[hsl(var(--dashboard-main-fg))]"
          >
            Reason
          </label>
          <Select
            id="dispute-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value as DisputeReason)}
            required
          >
            {DISPUTE_REASONS.map((value) => (
              <option key={value} value={value}>
                {DISPUTE_REASON_LABELS[value]}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <label
            htmlFor="dispute-description"
            className="mb-1 block text-sm font-medium text-[hsl(var(--dashboard-main-fg))]"
          >
            Description
          </label>
          <textarea
            id="dispute-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={5}
            minLength={10}
            maxLength={5000}
            placeholder="Describe the issue in detail…"
            className="w-full rounded-lg border border-[hsl(var(--dashboard-sidebar-border))] bg-[hsl(var(--dashboard-main-bg))] px-3 py-2 text-sm text-[hsl(var(--dashboard-main-fg))]"
            required
          />
        </div>
        <button
          type="submit"
          disabled={submitting || description.trim().length < 10}
          className="rounded-lg bg-[hsl(var(--dashboard-accent))] px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {submitting ? 'Submitting…' : 'Submit dispute'}
        </button>
      </form>
    </Card>
  );
}
