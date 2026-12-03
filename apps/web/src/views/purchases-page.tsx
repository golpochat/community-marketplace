'use client';

import Link from 'next/link';
import { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';

import type {
  BuyerStatementIntentResponse,
  BuyerStatementStatusResponse,
  Payment,
  PaymentIntentResponse,
  PendingReviewItem,
  CashbackEstimate,
} from '@community-marketplace/types';
import { formatCurrency } from '@community-marketplace/utils';
import { DashboardCard, PageHeader } from '@community-marketplace/ui-dashboard';
import { Dialog, useAppFeedback } from '@community-marketplace/ui';

import { StripeCheckoutPanel } from '@/components/payments/stripe-checkout-form';
import { BoostCheckoutPanel } from '@/components/payments/boost-checkout-panel';
import { PayListingPicker } from '@/components/payments/pay-listing-picker';
import { RefundRequestDialog } from '@/components/payments/refund-request-dialog';
import { Pagination } from '@/components/shared/pagination';
import { ReviewPromptDialog } from '@/components/trust/review-prompt-dialog';
import { monetizationService } from '@/services/monetization.service';
import type { StatementExportFormat } from '@/services/monetization.service';
import { paymentsService } from '@/services/payments.service';
import { trustService } from '@/services/trust.service';
import { LoadingState } from '@/components/LoadingState';
import { StatementExportButtons } from '@/components/dashboard/statement-export-buttons';

const HISTORY_PAGE_SIZE = 10;

function currentStatementDefaults() {
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1 };
}

function formatPaymentError(message: string): string {
  if (message.includes('Stripe Connect') || message.includes('not ready to receive')) {
    return 'The seller has not finished Stripe payout setup yet. Ask them to complete Connect under Seller → Earnings.';
  }
  if (message.includes('not available for purchase')) {
    return 'This listing is no longer available for purchase.';
  }
  return message;
}

export default function BuyerPurchasesPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <BuyerPurchasesContent />
    </Suspense>
  );
}

function BuyerPurchasesContent() {
  const searchParams = useSearchParams();
  const feedback = useAppFeedback();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [historyPage, setHistoryPage] = useState(1);
  const [historyTotal, setHistoryTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedListingId, setSelectedListingId] = useState('');
  const [intent, setIntent] = useState<PaymentIntentResponse | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [statementModalOpen, setStatementModalOpen] = useState(false);
  const [refundingId, setRefundingId] = useState<string | null>(null);
  const [refundTarget, setRefundTarget] = useState<Payment | null>(null);
  const [downloadingReceiptId, setDownloadingReceiptId] = useState<string | null>(null);
  const [pendingReviews, setPendingReviews] = useState<PendingReviewItem[]>([]);
  const [dismissedReviewIds, setDismissedReviewIds] = useState<Set<string>>(new Set());
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [cashbackEstimate, setCashbackEstimate] = useState<CashbackEstimate | null>(null);
  const [statementPeriod, setStatementPeriod] = useState(currentStatementDefaults);
  const [statementStatus, setStatementStatus] = useState<BuyerStatementStatusResponse | null>(null);
  const [statementIntent, setStatementIntent] = useState<BuyerStatementIntentResponse | null>(null);
  const [statementLoading, setStatementLoading] = useState(false);
  const [downloadingStatement, setDownloadingStatement] = useState<StatementExportFormat | null>(null);

  const loadPendingReviews = useCallback(async () => {
    try {
      const pending = await trustService.getPendingBuyerReviews();
      setPendingReviews(pending);
    } catch {
      setPendingReviews([]);
    }
  }, []);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await paymentsService.getBuyerHistory(historyPage, HISTORY_PAGE_SIZE);
      setPayments(response.data ?? []);
      setHistoryTotal(response.meta?.total ?? response.data?.length ?? 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load purchases');
    } finally {
      setLoading(false);
    }
  }, [historyPage]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  useEffect(() => {
    void loadPendingReviews();
  }, [loadPendingReviews]);

  useEffect(() => {
    if (searchParams.get('checkout') === 'success') {
      feedback.success(
        'Payment successful',
        'Your purchase will appear in history shortly.',
      );
      void loadHistory();
      void loadPendingReviews();
    } else if (searchParams.get('checkout') === 'cancelled') {
      feedback.info('Checkout cancelled', 'You can try again when ready.');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- show once per checkout redirect
  }, [searchParams, loadHistory, loadPendingReviews]);

  useEffect(() => {
    if (!selectedListingId) {
      setCashbackEstimate(null);
      return;
    }
    void monetizationService
      .estimateCashback(selectedListingId)
      .then(setCashbackEstimate)
      .catch(() => setCashbackEstimate(null));
  }, [selectedListingId]);

  const loadStatementStatus = useCallback(async () => {
    setStatementLoading(true);
    try {
      const status = await monetizationService.getBuyerStatementStatus(
        statementPeriod.year,
        statementPeriod.month,
      );
      setStatementStatus(status);
    } catch {
      setStatementStatus(null);
    } finally {
      setStatementLoading(false);
    }
  }, [statementPeriod.month, statementPeriod.year]);

  useEffect(() => {
    if (statementModalOpen) {
      void loadStatementStatus();
    }
  }, [statementModalOpen, loadStatementStatus]);

  const visiblePendingReview = pendingReviews.find(
    (item) => !dismissedReviewIds.has(item.listingId),
  );

  async function handleCreateIntent(event: React.FormEvent) {
    event.preventDefault();
    if (!selectedListingId) return;
    setActionLoading(true);
    setError(null);
    try {
      const result = await paymentsService.createPaymentIntent(selectedListingId);
      setIntent(result);
    } catch (err) {
      setError(formatPaymentError(err instanceof Error ? err.message : 'Failed to create payment'));
    } finally {
      setActionLoading(false);
    }
  }

  async function handlePaymentSuccess() {
    setIntent(null);
    setSelectedListingId('');
    setPayModalOpen(false);
    await Promise.all([loadHistory(), loadPendingReviews()]);
  }

  function closePayModal() {
    if (actionLoading) return;
    setPayModalOpen(false);
    setIntent(null);
    setSelectedListingId('');
  }

  async function handleDownloadReceipt(payment: Payment) {
    setDownloadingReceiptId(payment.id);
    setError(null);
    try {
      await paymentsService.downloadBuyerReceipt(payment.id, payment.receiptNumber);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to download receipt');
    } finally {
      setDownloadingReceiptId(null);
    }
  }

  async function handleUnlockStatement() {
    if (statementStatus && !statementStatus.available) {
      setError(
        statementStatus.unavailableReason ??
          'A statement is not available for this period.',
      );
      return;
    }
    setStatementLoading(true);
    setError(null);
    try {
      const response = await monetizationService.createBuyerStatementIntent(
        statementPeriod.year,
        statementPeriod.month,
      );
      setStatementIntent(response);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start statement unlock');
    } finally {
      setStatementLoading(false);
    }
  }

  async function handleDownloadStatement(format: StatementExportFormat) {
    setDownloadingStatement(format);
    setError(null);
    try {
      await monetizationService.downloadBuyerStatement(statementPeriod.year, statementPeriod.month, format);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to download statement');
    } finally {
      setDownloadingStatement(null);
    }
  }

  async function handleStatementPaymentSuccess() {
    setStatementIntent(null);
    await loadStatementStatus();
    feedback.success(
      'Statement unlocked',
      'You can download it below in PDF, CSV, or Excel.',
    );
  }

  async function handleRefundSubmit(reason?: string) {
    if (!refundTarget) return;
    setRefundingId(refundTarget.id);
    setError(null);
    try {
      await paymentsService.requestRefund(refundTarget.id, reason);
      setRefundTarget(null);
      feedback.success(
        'Refund requested',
        'An admin will review it. You cannot submit another request while this one is pending.',
      );
      await Promise.all([loadHistory(), loadPendingReviews()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to request refund');
    } finally {
      setRefundingId(null);
    }
  }

  const historyTotalPages = Math.max(1, Math.ceil(historyTotal / HISTORY_PAGE_SIZE));

  return (
    <>
      <PageHeader title="Purchases" description="Track your purchases and receipts." />

      {error && <p className="mb-4 text-sm text-destructive">{error}</p>}

      {visiblePendingReview ? (
        <div className="mb-6 flex flex-col gap-3 rounded-lg border border-[hsl(var(--dashboard-sidebar-border))] bg-card px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-[hsl(var(--dashboard-main-fg))]">
              Rate your experience
              {visiblePendingReview.counterpartyName
                ? ` with ${visiblePendingReview.counterpartyName}`
                : ''}
            </p>
            <p className="text-xs text-[hsl(var(--dashboard-sidebar-muted))]">
              Optional — only shown after a settled purchase.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setReviewModalOpen(true)}
              className="rounded-lg bg-[hsl(var(--dashboard-accent))] px-3 py-1.5 text-xs font-medium text-white hover:opacity-90"
            >
              Leave a review
            </button>
            <button
              type="button"
              onClick={() => {
                setReviewModalOpen(false);
                setDismissedReviewIds((current) =>
                  new Set(current).add(visiblePendingReview.listingId),
                );
              }}
              className="rounded-lg border border-[hsl(var(--dashboard-sidebar-border))] px-3 py-1.5 text-xs font-medium text-[hsl(var(--dashboard-main-fg))] hover:bg-[hsl(var(--dashboard-sidebar-active)/0.35)]"
            >
              Later
            </button>
          </div>
        </div>
      ) : null}

      <div className="mb-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setPayModalOpen(true)}
          className="rounded-lg bg-[hsl(var(--dashboard-accent))] px-4 py-2 text-sm font-medium text-white hover:opacity-90"
        >
          Pay for a listing
        </button>
        <span
          title={
            !loading && historyTotal === 0
              ? 'Purchase a listing first — statements need purchases to include.'
              : undefined
          }
        >
          <button
            type="button"
            onClick={() => setStatementModalOpen(true)}
            disabled={!loading && historyTotal === 0}
            className="rounded-lg border border-[hsl(var(--dashboard-sidebar-border))] px-4 py-2 text-sm font-medium text-[hsl(var(--dashboard-main-fg))] hover:bg-[hsl(var(--dashboard-sidebar-active)/0.35)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Purchase statement
          </button>
        </span>
      </div>

      <DashboardCard title="Purchase history">
        {loading && (
          <p className="text-sm text-[hsl(var(--dashboard-sidebar-muted))]">Loading...</p>
        )}
        {!loading && payments.length === 0 && (
          <p className="text-sm text-[hsl(var(--dashboard-sidebar-muted))]">No purchases yet.</p>
        )}
        <ul className="space-y-2">
          {payments.map((payment) => (
            <li
              key={payment.id}
              className="flex flex-col gap-2 rounded-lg border border-[hsl(var(--dashboard-sidebar-border))] bg-card px-3 py-2 text-sm sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="font-semibold text-[hsl(var(--dashboard-main-fg))]">
                  {formatCurrency(payment.amount, payment.currency)}
                </p>
                <p className="text-xs text-[hsl(var(--dashboard-main-fg))]">
                  Listing: {payment.listingTitle ?? payment.listingId}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="w-fit rounded-full bg-[hsl(var(--dashboard-sidebar-active)/0.5)] px-2 py-0.5 text-xs capitalize text-[hsl(var(--dashboard-main-fg))]">
                  {payment.status}
                </span>
                {payment.activeRefundStatus === 'pending' ||
                payment.activeRefundStatus === 'approved' ? (
                  <span className="w-fit rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">
                    Refund {payment.activeRefundStatus}
                  </span>
                ) : null}
                {payment.status === 'succeeded' && (
                  <>
                    <button
                      type="button"
                      onClick={() => void handleDownloadReceipt(payment)}
                      disabled={downloadingReceiptId === payment.id}
                      className="rounded-md border border-[hsl(var(--dashboard-sidebar-border))] px-2 py-1 text-xs font-medium text-[hsl(var(--dashboard-main-fg))] hover:bg-[hsl(var(--dashboard-sidebar-active)/0.35)] disabled:opacity-50"
                    >
                      {downloadingReceiptId === payment.id ? 'Downloading…' : 'Receipt'}
                    </button>
                    <Link
                      href={`/account/disputes/create?listingId=${payment.listingId}&paymentId=${payment.id}`}
                      className="rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-xs font-medium text-amber-900 hover:bg-amber-100"
                    >
                      Open dispute
                    </Link>
                    {!payment.activeRefundStatus ? (
                      <button
                        type="button"
                        onClick={() => setRefundTarget(payment)}
                        disabled={refundingId === payment.id}
                        className="rounded-md border border-[hsl(var(--dashboard-sidebar-border))] px-2 py-1 text-xs font-medium text-[hsl(var(--dashboard-main-fg))] hover:bg-[hsl(var(--dashboard-sidebar-active)/0.35)] disabled:opacity-50"
                      >
                        {refundingId === payment.id ? 'Requesting…' : 'Request refund'}
                      </button>
                    ) : null}
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
        <Pagination
          className="mt-4"
          page={historyPage}
          totalPages={historyTotalPages}
          onPageChange={setHistoryPage}
        />
      </DashboardCard>

      {visiblePendingReview ? (
        <ReviewPromptDialog
          open={reviewModalOpen}
          listingId={visiblePendingReview.listingId}
          sellerName={visiblePendingReview.counterpartyName}
          onSubmitted={() => {
            void loadPendingReviews();
          }}
          onClose={() => setReviewModalOpen(false)}
        />
      ) : null}

      <Dialog
        open={payModalOpen}
        onOpenChange={(next) => {
          if (!next) closePayModal();
          else setPayModalOpen(true);
        }}
        title={intent ? 'Complete payment' : 'Pay for a listing'}
        description={
          intent
            ? undefined
            : 'Search a live listing, pick a saved favorite, or paste a listing link. Prefer Buy now on the listing page when you can.'
        }
        footer={<div />}
      >
        {!intent ? (
          <>
            <PayListingPicker
              selectedId={selectedListingId}
              disabled={actionLoading}
              onSelect={(listing) => setSelectedListingId(listing?.id ?? '')}
            />
            {cashbackEstimate?.eligible ? (
              <p className="mt-4 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-900">
                You will earn {formatCurrency(cashbackEstimate.amount, 'EUR')} credit. Unlocks on{' '}
                {new Date(cashbackEstimate.unlockAt).toLocaleDateString()}.
              </p>
            ) : null}
            <form onSubmit={handleCreateIntent} className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={closePayModal}
                className="rounded-lg border border-[hsl(var(--dashboard-sidebar-border))] px-4 py-2 text-sm font-medium text-[hsl(var(--dashboard-main-fg))]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={actionLoading || !selectedListingId}
                className="rounded-lg bg-[hsl(var(--dashboard-accent))] px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
              >
                {actionLoading ? 'Creating…' : 'Continue to payment'}
              </button>
            </form>
          </>
        ) : (
          <>
            <div className="mb-4 space-y-1 text-sm text-[hsl(var(--dashboard-main-fg))]">
              <p>
                Amount: {formatCurrency(intent.payment.amount, intent.payment.currency)}
              </p>
              <p className="capitalize">Status: {intent.payment.status}</p>
            </div>
            <StripeCheckoutPanel intent={intent} onSuccess={() => void handlePaymentSuccess()} />
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={closePayModal}
                className="rounded-lg border border-[hsl(var(--dashboard-sidebar-border))] px-4 py-2 text-sm font-medium text-[hsl(var(--dashboard-main-fg))]"
              >
                Close
              </button>
            </div>
          </>
        )}
      </Dialog>

      <Dialog
        open={statementModalOpen}
        onOpenChange={(next) => {
          if (!next) {
            setStatementModalOpen(false);
            setStatementIntent(null);
          } else {
            setStatementModalOpen(true);
          }
        }}
        title="Purchase statement"
        description={`Download a monthly PDF summary of your marketplace purchases. Unlock once per month${
          statementStatus
            ? ` for ${formatCurrency(statementStatus.price, statementStatus.currency)}`
            : ''
        }.`}
        footer={<div />}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="text-sm text-[hsl(var(--dashboard-main-fg))]">
            Month
            <select
              value={statementPeriod.month}
              onChange={(e) => {
                setStatementIntent(null);
                setStatementPeriod((current) => ({ ...current, month: Number(e.target.value) }));
              }}
              className="mt-1 block w-full rounded-lg border border-[hsl(var(--dashboard-sidebar-border))] bg-card px-3 py-2 text-sm"
            >
              {Array.from({ length: 12 }, (_, index) => index + 1).map((month) => (
                <option key={month} value={month}>
                  {new Date(2000, month - 1, 1).toLocaleString('en-IE', { month: 'long' })}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm text-[hsl(var(--dashboard-main-fg))]">
            Year
            <input
              type="number"
              min={2020}
              max={new Date().getFullYear()}
              value={statementPeriod.year}
              onChange={(e) => {
                setStatementIntent(null);
                setStatementPeriod((current) => ({ ...current, year: Number(e.target.value) }));
              }}
              className="mt-1 block w-full rounded-lg border border-[hsl(var(--dashboard-sidebar-border))] bg-card px-3 py-2 text-sm"
            />
          </label>
          {statementStatus?.unlocked ? (
            <StatementExportButtons
              onDownload={handleDownloadStatement}
              downloading={downloadingStatement}
            />
          ) : (
            <button
              type="button"
              onClick={() => void handleUnlockStatement()}
              disabled={
                statementLoading ||
                Boolean(statementIntent) ||
                Boolean(statementStatus && !statementStatus.available)
              }
              title={
                statementStatus && !statementStatus.available
                  ? statementStatus.unavailableReason
                  : undefined
              }
              className="rounded-lg bg-[hsl(var(--dashboard-accent))] px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
            >
              {statementLoading
                ? 'Checking…'
                : statementStatus?.available
                  ? `Unlock for ${formatCurrency(statementStatus.price, statementStatus.currency)}`
                  : statementStatus
                    ? 'Unavailable'
                    : 'Unlock statement'}
            </button>
          )}
        </div>
        {statementStatus && !statementStatus.unlocked && !statementStatus.available ? (
          <p className="mt-3 text-sm text-[hsl(var(--dashboard-sidebar-muted))]" role="status">
            {statementStatus.unavailableReason ??
              'A statement is not available for this period.'}
          </p>
        ) : null}
        {statementIntent && statementStatus?.available ? (
          <div className="mt-4 border-t border-[hsl(var(--dashboard-sidebar-border))] pt-4">
            <BoostCheckoutPanel
              intent={statementIntent}
              onSuccess={() => void handleStatementPaymentSuccess()}
              confirmPurchase={monetizationService.confirmBuyerStatement}
              confirmLabel="Pay and unlock statement"
            />
          </div>
        ) : null}
        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={() => {
              setStatementModalOpen(false);
              setStatementIntent(null);
            }}
            className="rounded-lg border border-[hsl(var(--dashboard-sidebar-border))] px-4 py-2 text-sm font-medium text-[hsl(var(--dashboard-main-fg))]"
          >
            Close
          </button>
        </div>
      </Dialog>

      <RefundRequestDialog
        open={refundTarget !== null}
        payment={refundTarget}
        loading={refundingId !== null}
        onConfirm={(reason) => void handleRefundSubmit(reason)}
        onClose={() => {
          if (refundingId === null) setRefundTarget(null);
        }}
      />
    </>
  );
}
