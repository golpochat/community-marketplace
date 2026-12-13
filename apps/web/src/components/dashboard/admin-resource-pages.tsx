'use client';

import { useCallback, useEffect, useState } from 'react';

import type { Category, ListingStatus, ModerationReport, Payment, PaymentRefund, PlatformGovernanceSettings, PlatformGovernanceStatus, SuperAdminActivityEvent, UserProfile } from '@community-marketplace/types';
import { isPrivilegedSystemRole } from '@community-marketplace/types';
import { capitalize, compactUuid, formatCurrency, formatDateTime } from '@community-marketplace/utils';
import {
  Card,
  IconActionButton,
  IconActionGroup,
  ListingStatusBadge,
  TruncatedText,
} from '@community-marketplace/ui-dashboard';

import { Dialog, Select, useAppFeedback } from '@community-marketplace/ui';

import { TableIdentityCell } from '@/components/dashboard/table-identity-cell';
import { ReasonPromptDialog } from '@/components/shared/reason-prompt-dialog';
import {
  LISTING_REJECT_REASON_PRESETS,
  LISTING_REMOVE_REASON_PRESETS,
} from '@/lib/listing-moderation-reasons';
import {
  MODERATION_ACTION_REASON_PRESETS,
  REFUND_REJECT_REASON_PRESETS,
} from '@/lib/admin-reason-presets';
import { AdminRbacManager } from '@/components/dashboard/admin-rbac-manager';
import { AdminEmailSettingsCard } from '@/components/dashboard/admin-email-settings';
import { AdminPlatformGovernanceCard } from '@/components/dashboard/admin-platform-governance';
import { DashboardPageShell, DataTable, KeyValueList } from '@/components/dashboard/async-resource';
import { AdminTableFooter } from '@/components/dashboard/admin-table-footer';
import {
  DashboardClearFiltersButton,
  DashboardTableBody,
} from '@/components/dashboard/dashboard-filtered-empty-state';
import { AdminListingReviewDialog } from '@/components/dashboard/admin-listing-review-dialog';
import { AdminListingStatusHistoryDialog } from '@/components/dashboard/admin-listing-status-history-dialog';
import { DashboardSectionTabs } from '@/components/dashboard/dashboard-section-tabs';
import { ConfirmDialog } from '@/components/admin/seller-verification/confirm-dialog';
import {
  UserModerationModal,
  type UserModerationAction,
  type UserModerationSubmitPayload,
} from '@/components/admin/users/user-moderation-modal';
import { UserStatusHistoryModal } from '@/components/admin/users/user-status-history-modal';
import { VerifiedSellerIcon } from '@/components/trust/verified-seller-icon';
import {
  formatNotificationChannelLabel,
  formatNotificationTypeLabel,
  NotificationDeliveryStatusBadge,
} from '@/components/notifications/notification-delivery-labels';
import { usePaginatedQuery } from '@/hooks/use-paginated-query';
import { formatAdminRecordRef } from '@/lib/admin-record-ref';
import {
  formatActivityDetail,
  formatActivityEventType,
  formatActivitySource,
} from '@/lib/super-admin-activity';
import { adminService, type AdminServiceRole } from '@/services/admin.service';
import { listingsService } from '@/services/listings.service';

function moderationReportTarget(report: {
  listingId?: string;
  messageId?: string;
  targetUserId?: string;
}): string {
  if (report.listingId) return 'listing';
  if (report.messageId) return 'message';
  if (report.targetUserId) return 'user';
  return '—';
}

type UserStatusFilter = 'active' | 'inactive' | 'suspended' | '';

export function AdminUsersPage({ role }: { role: AdminServiceRole }) {
  const feedback = useAppFeedback();
  const [actingUserId, setActingUserId] = useState<string | null>(null);
  const [moderationTarget, setModerationTarget] = useState<{
    user: UserProfile;
    action: UserModerationAction;
  } | null>(null);
  const [reinstateTarget, setReinstateTarget] = useState<UserProfile | null>(null);
  const [activateTarget, setActivateTarget] = useState<UserProfile | null>(null);
  const [historyTarget, setHistoryTarget] = useState<UserProfile | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<UserStatusFilter>('');
  const [pageSize, setPageSize] = useState(10);

  const fetchUsers = useCallback(
    (page: number, limit: number) =>
      adminService.listUsers(role, {
        page,
        limit,
        ...(searchQuery.trim() ? { search: searchQuery.trim() } : {}),
        ...(statusFilter ? { status: statusFilter } : {}),
      }),
    [role, searchQuery, statusFilter],
  );

  const {
    page,
    setPage,
    data: users,
    meta,
    loading,
    error,
    totalPages,
    reload,
  } = usePaginatedQuery({ fetcher: fetchUsers, limit: pageSize });

  async function handleModerationSubmit(payload: UserModerationSubmitPayload) {
    if (!moderationTarget) return;
    const { user, action } = moderationTarget;
    setActingUserId(user.id);
    try {
      if (action === 'suspend') {
        await adminService.suspendUser(role, user.id, payload.reason || undefined);
        feedback.success('User suspended', `${user.email} can no longer access the marketplace.`);
      } else if (action === 'deactivate') {
        await adminService.updateMarketplaceUserStatus(
          role,
          user.id,
          'inactive',
          payload.reason || undefined,
        );
        feedback.success('User deactivated', `${user.email} is inactive and cannot sign in.`);
      } else {
        await adminService.banUser(
          role,
          user.id,
          payload.banType ?? 'permanent',
          payload.reason || undefined,
          payload.expiresAt,
        );
        feedback.success('User banned', `${user.email} has been banned.`);
      }
      setModerationTarget(null);
      await reload();
    } catch (err) {
      feedback.error(
        `Failed to ${action} user`,
        err instanceof Error ? err.message : 'Please try again.',
      );
    } finally {
      setActingUserId(null);
    }
  }

  async function handleReinstate() {
    if (!reinstateTarget) return;
    const user = reinstateTarget;
    setActingUserId(user.id);
    try {
      const details = await adminService.getUserDetails(role, user.id);
      for (const ban of details.activeBans ?? []) {
        await adminService.unbanUser(role, user.id, ban.id);
      }
      await adminService.unsuspendUser(role, user.id);
      feedback.success('User reinstated', `${user.email} can sign in again.`);
      setReinstateTarget(null);
      await reload();
    } catch (err) {
      feedback.error(
        'Failed to reinstate user',
        err instanceof Error ? err.message : 'Please try again.',
      );
    } finally {
      setActingUserId(null);
    }
  }

  async function handleActivate() {
    if (!activateTarget) return;
    const user = activateTarget;
    setActingUserId(user.id);
    try {
      await adminService.updateMarketplaceUserStatus(role, user.id, 'active');
      feedback.success('User activated', `${user.email} can sign in again.`);
      setActivateTarget(null);
      await reload();
    } catch (err) {
      feedback.error(
        'Failed to activate user',
        err instanceof Error ? err.message : 'Please try again.',
      );
    } finally {
      setActingUserId(null);
    }
  }

  const hasActiveFilters = Boolean(searchQuery || statusFilter);
  const clearUserFilters = () => {
    setSearchQuery('');
    setStatusFilter('');
    setPage(1);
  };

  const rows = users.map((user) => {
    const isProtectedRole = isPrivilegedSystemRole(user.role);
    const isActing = actingUserId === user.id;
    const isSuspended = user.status === 'suspended';
    const isInactive = user.status === 'inactive';
    const isActive = user.status === 'active';
    const isVerified = Boolean(user.verificationBadge) || user.sellerStatus === 'verified';

    return [
      <TableIdentityCell
        key={`${user.id}-name`}
        title={
          <span className="inline-flex flex-wrap items-center gap-1.5">
            <span>{user.displayName ?? user.email}</span>
            {isVerified ? <VerifiedSellerIcon size="md" /> : null}
          </span>
        }
        meta={user.email}
      />,
      user.status,
      <div key={user.id} className="flex flex-wrap gap-2">
        <IconActionGroup>
          <IconActionButton
            icon="scroll"
            label="Status history"
            disabled={isActing}
            onClick={() => setHistoryTarget(user)}
          />
          {isSuspended ? (
            <IconActionButton
              icon="circle-check"
              label={isActing ? 'Working…' : 'Reinstate user'}
              variant="accent"
              disabled={isProtectedRole || isActing}
              onClick={() => setReinstateTarget(user)}
            />
          ) : null}
          {isInactive ? (
            <IconActionButton
              icon="circle-check"
              label={isActing ? 'Working…' : 'Activate user'}
              variant="accent"
              disabled={isProtectedRole || isActing}
              onClick={() => setActivateTarget(user)}
            />
          ) : null}
          {isActive ? (
            <>
              <IconActionButton
                icon="archive"
                label={isActing ? 'Working…' : 'Deactivate user'}
                disabled={isProtectedRole || isActing}
                onClick={() => setModerationTarget({ user, action: 'deactivate' })}
              />
              <IconActionButton
                icon="user-minus"
                label={isActing ? 'Working…' : 'Suspend user'}
                disabled={isProtectedRole || isActing}
                onClick={() => setModerationTarget({ user, action: 'suspend' })}
              />
              <IconActionButton
                icon="ban"
                label="Ban user"
                variant="danger"
                disabled={isProtectedRole || isActing}
                onClick={() => setModerationTarget({ user, action: 'ban' })}
              />
            </>
          ) : null}
        </IconActionGroup>
      </div>,
    ];
  });

  return (
    <>
      <DashboardPageShell
        title="Users Management"
        description="Manage marketplace member accounts — activate, deactivate, suspend, or ban with a recorded status history."
        loading={loading}
        error={error}
        empty={!loading && !error && rows.length === 0}
        emptyPreserveFilters
        emptyTitle="No users found"
      >
        <Card>
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search name or email"
              className="min-w-[220px] flex-1 rounded-lg border border-[hsl(var(--dashboard-sidebar-border))] px-3 py-2 text-sm text-[hsl(var(--dashboard-main-fg))]"
              aria-label="Search users"
            />
            <Select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as UserStatusFilter);
                setPage(1);
              }}
              density="compact"
              className="w-auto min-w-[9rem]"
              aria-label="Filter users by status"
            >
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="suspended">Suspended</option>
            </Select>
          </div>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 text-sm text-[hsl(var(--dashboard-sidebar-muted))]">
            <label className="flex items-center gap-2">
              Rows per page
              <Select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                density="compact"
                className="w-auto min-w-[5rem]"
                aria-label="Rows per page"
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </Select>
            </label>
            {(searchQuery || statusFilter) && (
              <DashboardClearFiltersButton onClick={clearUserFilters} />
            )}
          </div>
          <DashboardTableBody
            isEmpty={rows.length === 0}
            emptyTitle="No users found"
            hasActiveFilters={hasActiveFilters}
            onClearFilters={clearUserFilters}
          >
            <DataTable columns={['User', 'Status', 'Actions']} rows={rows} />
            <AdminTableFooter
              page={page}
              totalPages={totalPages}
              total={meta.total}
              onPageChange={setPage}
            />
          </DashboardTableBody>
        </Card>
      </DashboardPageShell>

      <UserModerationModal
        open={moderationTarget != null}
        action={moderationTarget?.action ?? 'suspend'}
        userEmail={moderationTarget?.user.email ?? ''}
        userName={moderationTarget?.user.displayName}
        loading={actingUserId != null}
        onSubmit={(payload) => void handleModerationSubmit(payload)}
        onClose={() => {
          if (actingUserId == null) setModerationTarget(null);
        }}
      />

      <UserStatusHistoryModal
        open={historyTarget != null}
        userId={historyTarget?.id ?? null}
        userEmail={historyTarget?.email ?? ''}
        role={role}
        onClose={() => setHistoryTarget(null)}
      />

      <ConfirmDialog
        open={reinstateTarget != null}
        title="Reinstate user"
        message={
          reinstateTarget
            ? `Restore ${reinstateTarget.email} to active status and lift any active bans?`
            : ''
        }
        confirmLabel="Reinstate"
        tone="primary"
        loading={actingUserId != null}
        onConfirm={() => void handleReinstate()}
        onCancel={() => {
          if (actingUserId == null) setReinstateTarget(null);
        }}
      />

      <ConfirmDialog
        open={activateTarget != null}
        title="Activate user"
        message={
          activateTarget
            ? `Set ${activateTarget.email} back to active so they can sign in?`
            : ''
        }
        confirmLabel="Activate"
        tone="primary"
        loading={actingUserId != null}
        onConfirm={() => void handleActivate()}
        onCancel={() => {
          if (actingUserId == null) setActivateTarget(null);
        }}
      />
    </>
  );
}

export function AdminListingsPage({ role }: { role: AdminServiceRole }) {
  const feedback = useAppFeedback();
  const [actingListingId, setActingListingId] = useState<string | null>(null);
  const [reviewListingId, setReviewListingId] = useState<string | null>(null);
  const [historyListing, setHistoryListing] = useState<{ id: string; title: string } | null>(null);
  const [listingPrompt, setListingPrompt] = useState<
    | { kind: 'reject'; listingId: string }
    | { kind: 'remove'; listingId: string }
    | { kind: 'restore'; listingId: string }
    | null
  >(null);
  const [statusFilter, setStatusFilter] = useState<ListingStatus | ''>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [sellerFilter, setSellerFilter] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    void listingsService.getCategories().then(setCategories).catch(() => setCategories([]));
  }, []);

  const fetchListings = useCallback(
    (page: number, limit: number) =>
      adminService.listListings(role, {
        page,
        limit,
        ...(statusFilter ? { status: statusFilter } : {}),
        ...(searchQuery.trim() ? { search: searchQuery.trim() } : {}),
        ...(categoryFilter ? { categoryId: categoryFilter } : {}),
        ...(sellerFilter.trim() ? { sellerId: sellerFilter.trim() } : {}),
      }),
    [role, statusFilter, searchQuery, categoryFilter, sellerFilter],
  );

  const { page, setPage, data, meta, loading, error, totalPages, reload } = usePaginatedQuery({
    fetcher: fetchListings,
  });

  const hasActiveFilters = Boolean(
    searchQuery.trim() || categoryFilter || sellerFilter.trim() || statusFilter,
  );
  const clearListingFilters = () => {
    setSearchQuery('');
    setCategoryFilter('');
    setSellerFilter('');
    setStatusFilter('');
    setPage(1);
  };

  async function handleApprove(listingId: string) {
    setActingListingId(listingId);
    try {
      await adminService.approveListing(role, listingId);
      feedback.success('Listing approved', 'The seller can publish once other checks pass.');
      await reload();
      if (reviewListingId === listingId) setReviewListingId(null);
    } catch (err) {
      feedback.error(
        'Failed to approve listing',
        err instanceof Error ? err.message : 'Please try again.',
      );
    } finally {
      setActingListingId(null);
    }
  }

  async function handleListingPromptConfirm(value: string) {
    if (!listingPrompt) return;
    setActingListingId(listingPrompt.listingId);
    try {
      if (listingPrompt.kind === 'reject') {
        await adminService.rejectListing(role, listingPrompt.listingId, value);
        feedback.success('Listing rejected', 'The seller has been notified.');
      } else if (listingPrompt.kind === 'remove') {
        await adminService.removeListing(role, listingPrompt.listingId, value || undefined);
        feedback.success('Listing removed', 'The listing is no longer visible.');
      } else {
        const targetStatus = value === 'draft' ? 'draft' : 'expired';
        await adminService.restoreListing(role, listingPrompt.listingId, targetStatus);
        feedback.success('Listing restored', `Restored as ${targetStatus}.`);
      }
      setListingPrompt(null);
      await reload();
    } catch (err) {
      feedback.error(
        'Listing action failed',
        err instanceof Error ? err.message : 'Please try again.',
      );
    } finally {
      setActingListingId(null);
    }
  }

  const rows = data.map((listing) => {
    const isActing = actingListingId === listing.id;

    return [
      <TableIdentityCell
        key={`title-${listing.id}`}
        title={<TruncatedText text={listing.title} />}
        meta={formatCurrency(listing.price, listing.currency)}
      />,
      <ListingStatusBadge key={`status-${listing.id}`} status={listing.status} />,
      <div key={`dates-${listing.id}`} className="space-y-0.5 text-xs text-[hsl(var(--dashboard-sidebar-muted))]">
        <div>Created: {formatDateTime(listing.createdAt)}</div>
        {listing.activatedAt && <div>Activated: {formatDateTime(listing.activatedAt)}</div>}
        <div>Updated: {formatDateTime(listing.updatedAt)}</div>
        {listing.expiresAt && <div>Expires: {formatDateTime(listing.expiresAt)}</div>}
        {listing.endedAt && <div>Ended: {formatDateTime(listing.endedAt)}</div>}
      </div>,
      listing.status === 'pending_review' ? (
        <IconActionGroup key={`actions-${listing.id}`}>
          <IconActionButton
            icon="eye"
            label="Review listing"
            onClick={() => setReviewListingId(listing.id)}
          />
          <IconActionButton
            icon="check"
            label={isActing ? 'Approving…' : 'Approve listing'}
            variant="accent"
            disabled={isActing}
            onClick={() => void handleApprove(listing.id)}
          />
          <IconActionButton
            icon="x"
            label="Reject listing"
            variant="danger"
            disabled={isActing}
            onClick={() => setListingPrompt({ kind: 'reject', listingId: listing.id })}
          />
          <IconActionButton
            icon="scroll"
            label="Status history"
            onClick={() => setHistoryListing({ id: listing.id, title: listing.title })}
          />
        </IconActionGroup>
      ) : listing.status === 'active' ||
        listing.status === 'paused' ||
        listing.status === 'expired' ||
        listing.status === 'flagged' ||
        listing.status === 'under_investigation' ? (
        <IconActionGroup key={`actions-${listing.id}`}>
          <IconActionButton
            icon="trash"
            label="Remove listing"
            variant="danger"
            disabled={isActing}
            onClick={() => setListingPrompt({ kind: 'remove', listingId: listing.id })}
          />
          <IconActionButton
            icon="eye"
            label="Status history"
            onClick={() => setHistoryListing({ id: listing.id, title: listing.title })}
          />
        </IconActionGroup>
      ) : listing.status === 'removed' ? (
        <IconActionGroup key={`actions-${listing.id}`}>
          <IconActionButton
            icon="check"
            label="Restore listing"
            variant="accent"
            disabled={isActing}
            onClick={() => setListingPrompt({ kind: 'restore', listingId: listing.id })}
          />
          <IconActionButton
            icon="eye"
            label="Status history"
            onClick={() => setHistoryListing({ id: listing.id, title: listing.title })}
          />
        </IconActionGroup>
      ) : (
        <IconActionGroup key={`actions-${listing.id}`}>
          <IconActionButton
            icon="eye"
            label="Status history"
            onClick={() => setHistoryListing({ id: listing.id, title: listing.title })}
          />
        </IconActionGroup>
      ),
    ];
  });

  return (
    <DashboardPageShell
      title="Listings"
      description="Browse and manage marketplace listings. Approve only after a seller submits for review."
      loading={loading}
      error={error}
      empty={!loading && !error && rows.length === 0}
      emptyPreserveFilters
      emptyTitle="No listings found"
    >
      <AdminListingReviewDialog
        open={reviewListingId != null}
        listingId={reviewListingId}
        role={role}
        onClose={() => setReviewListingId(null)}
        onApproved={() => void reload()}
      />
      <AdminListingStatusHistoryDialog
        open={historyListing != null}
        listingId={historyListing?.id ?? null}
        listingTitle={historyListing?.title}
        role={role}
        onClose={() => setHistoryListing(null)}
      />
      <ReasonPromptDialog
        open={listingPrompt?.kind === 'reject'}
        elevated
        title="Reject listing"
        description="Pick a common cause, then add detail the seller will see."
        label="Rejection reason"
        presets={LISTING_REJECT_REASON_PRESETS}
        detailPlaceholder="Optional — what should the seller fix before resubmitting…"
        confirmLabel="Reject listing"
        variant="destructive"
        required
        loading={actingListingId === listingPrompt?.listingId}
        onConfirm={(reason) => void handleListingPromptConfirm(reason)}
        onClose={() => {
          if (actingListingId === null) setListingPrompt(null);
        }}
      />
      <ReasonPromptDialog
        open={listingPrompt?.kind === 'remove'}
        elevated
        title="Remove listing?"
        description="This permanently hides the listing from buyers. Confirm only if you are sure, then pick a cause."
        label="Removal reason"
        presets={LISTING_REMOVE_REASON_PRESETS}
        detailPlaceholder="Optional — extra context for audit and the seller…"
        confirmLabel="Remove listing"
        variant="destructive"
        required
        loading={actingListingId === listingPrompt?.listingId}
        onConfirm={(reason) => void handleListingPromptConfirm(reason)}
        onClose={() => {
          if (actingListingId === null) setListingPrompt(null);
        }}
      />
      <ReasonPromptDialog
        open={listingPrompt?.kind === 'restore'}
        elevated
        title="Restore listing"
        description='Type "expired" or "draft" for the restored status.'
        label="Target status"
        defaultValue="expired"
        placeholder="expired or draft"
        confirmLabel="Restore listing"
        required
        loading={actingListingId === listingPrompt?.listingId}
        onConfirm={(value) => void handleListingPromptConfirm(value)}
        onClose={() => {
          if (actingListingId === null) setListingPrompt(null);
        }}
      />
      <Card>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search title, description, seller…"
            className="min-w-[220px] flex-1 rounded-lg border border-[hsl(var(--dashboard-sidebar-border))] px-3 py-2 text-sm text-[hsl(var(--dashboard-main-fg))]"
            aria-label="Search listings"
          />
          <Select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            density="compact"
            className="w-auto min-w-[10rem]"
            aria-label="Filter listings by category"
          >
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </Select>
          <input
            type="text"
            value={sellerFilter}
            onChange={(e) => {
              setSellerFilter(e.target.value);
              setPage(1);
            }}
            placeholder="Seller user ID"
            className="min-w-[180px] rounded-lg border border-[hsl(var(--dashboard-sidebar-border))] px-3 py-2 text-sm text-[hsl(var(--dashboard-main-fg))]"
            aria-label="Filter listings by seller ID"
          />
          <Select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as ListingStatus | '');
              setPage(1);
            }}
            density="compact"
            className="w-auto min-w-[9rem]"
            aria-label="Filter listings by status"
          >
            <option value="">All statuses</option>
            <option value="draft">Draft</option>
            <option value="pending_review">Pending review</option>
            <option value="active">Active</option>
            <option value="paused">Paused</option>
            <option value="expired">Expired</option>
            <option value="sold">Sold</option>
            <option value="ended">Ended</option>
            <option value="removed">Removed</option>
            <option value="rejected">Rejected</option>
          </Select>
          {hasActiveFilters ? (
            <DashboardClearFiltersButton onClick={clearListingFilters} />
          ) : null}
        </div>
        <DashboardTableBody
          isEmpty={rows.length === 0}
          emptyTitle="No listings found"
          hasActiveFilters={hasActiveFilters}
          onClearFilters={clearListingFilters}
        >
          <DataTable columns={['Listing', 'Status', 'Timestamps', 'Actions']} rows={rows} />
          <AdminTableFooter
            page={page}
            totalPages={totalPages}
            total={meta.total}
            onPageChange={setPage}
          />
        </DashboardTableBody>
      </Card>
    </DashboardPageShell>
  );
}

export function AdminPaymentsPage({ role }: { role: AdminServiceRole }) {
  const feedback = useAppFeedback();
  const [activeTab, setActiveTab] = useState<'payments' | 'refunds'>('payments');
  const [actingRefundId, setActingRefundId] = useState<string | null>(null);
  const [rejectRefundTarget, setRejectRefundTarget] = useState<PaymentRefund | null>(null);
  const [refundDetail, setRefundDetail] = useState<PaymentRefund | null>(null);

  const fetchRows = useCallback(
    (page: number, limit: number) =>
      activeTab === 'payments'
        ? adminService.listPayments(role, { page, limit })
        : adminService.listPendingRefunds(role, { page, limit }),
    [activeTab, role],
  );

  const { page, setPage, data, meta, loading, error, totalPages, reload } = usePaginatedQuery<
    Payment | PaymentRefund
  >({
    fetcher: fetchRows,
  });

  async function handleRefundAction(refund: PaymentRefund, approve: boolean, reason?: string) {
    setActingRefundId(refund.id);
    try {
      await adminService.resolveRefund(role, { refundId: refund.id, approve, reason });
      feedback.success(
        approve ? 'Refund approved' : 'Refund rejected',
        approve
          ? 'Stripe refund initiated and payment marked refunded.'
          : 'The buyer has not been charged back.',
      );
      await reload();
    } catch (err) {
      feedback.error(
        approve ? 'Failed to approve refund' : 'Failed to reject refund',
        err instanceof Error ? err.message : 'Please try again.',
      );
    } finally {
      setActingRefundId(null);
    }
  }

  const paymentRows =
    activeTab === 'payments'
      ? (data as Payment[]).map((payment) => [
          <TableIdentityCell
            key={`${payment.id}-ref`}
            title={formatAdminRecordRef(payment.id, payment.receiptNumber)}
            meta={
              <>
                {formatCurrency(payment.amount, payment.currency)}
                {' · '}
                <TruncatedText
                  text={payment.listingTitle ?? compactUuid(payment.listingId)}
                  className="inline max-w-[12rem]"
                />
              </>
            }
          />,
          capitalize(payment.status.replace(/_/g, ' ')),
        ])
      : [];

  const refundRows =
    activeTab === 'refunds'
      ? (data as PaymentRefund[]).map((refund) => {
          const isActing = actingRefundId === refund.id;

          return [
            <TableIdentityCell
              key={`${refund.id}-ref`}
              title={formatAdminRecordRef(refund.id)}
              meta={
                <>
                  {formatCurrency(refund.amount, refund.currency)}
                  {' · '}
                  <TruncatedText text={refund.listingTitle ?? '—'} className="inline max-w-[10rem]" />
                  {' · '}
                  <TruncatedText text={refund.buyerEmail ?? '—'} className="inline max-w-[10rem]" />
                </>
              }
            />,
            <TruncatedText key={`${refund.id}-reason`} text={refund.reason ?? '—'} />,
            capitalize(refund.status.replace(/_/g, ' ')),
            <div key={refund.id} className="flex flex-wrap gap-2">
              <IconActionGroup>
                <IconActionButton
                  icon="eye"
                  label="View refund details"
                  onClick={() => setRefundDetail(refund)}
                />
                <IconActionButton
                  icon="check"
                  label={isActing ? 'Working…' : 'Approve refund'}
                  variant="accent"
                  disabled={isActing}
                  onClick={() => void handleRefundAction(refund, true)}
                />
                <IconActionButton
                  icon="x"
                  label="Reject refund"
                  variant="danger"
                  disabled={isActing}
                  onClick={() => setRejectRefundTarget(refund)}
                />
              </IconActionGroup>
            </div>,
          ];
        })
      : [];

  const rows = activeTab === 'payments' ? paymentRows : refundRows;
  const columns =
    activeTab === 'payments'
      ? ['Payment', 'Status']
      : ['Refund', 'Reason', 'Status', 'Actions'];

  return (
    <DashboardPageShell
      title="Payments"
      description="Monitor transactions and review pending buyer refund requests."
      loading={loading}
      error={error}
      empty={!loading && !error && rows.length === 0}
      emptyPreserveFilters
      emptyTitle={activeTab === 'payments' ? 'No payments found' : 'No pending refund requests'}
    >
      <DashboardSectionTabs
        items={[
          { id: 'payments', label: 'All payments' },
          { id: 'refunds', label: 'Pending refunds' },
        ]}
        activeId={activeTab}
        onChange={(id) => {
          setActiveTab(id as 'payments' | 'refunds');
          setPage(1);
        }}
      />
      <Card>
        <DashboardTableBody
          isEmpty={rows.length === 0}
          emptyTitle={activeTab === 'payments' ? 'No payments found' : 'No pending refund requests'}
          emptyDescription="Switch tabs above to view payments or pending refund requests."
        >
          <DataTable columns={columns} rows={rows} />
          <AdminTableFooter
            page={page}
            totalPages={totalPages}
            total={meta.total}
            onPageChange={setPage}
          />
        </DashboardTableBody>
      </Card>
      <Dialog
        open={refundDetail !== null}
        elevated
        onOpenChange={(next) => {
          if (!next) setRefundDetail(null);
        }}
        title="Refund request details"
        description="Review the full request before approving or rejecting."
        footer={
          refundDetail ? (
            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                className="rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground"
                onClick={() => setRefundDetail(null)}
              >
                Close
              </button>
              <button
                type="button"
                className="rounded-lg border border-destructive px-3 py-2 text-sm font-medium text-destructive disabled:opacity-50"
                disabled={actingRefundId === refundDetail.id}
                onClick={() => {
                  const target = refundDetail;
                  setRefundDetail(null);
                  setRejectRefundTarget(target);
                }}
              >
                Reject…
              </button>
              <button
                type="button"
                className="rounded-lg bg-[hsl(var(--dashboard-accent))] px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
                disabled={actingRefundId === refundDetail.id}
                onClick={() => {
                  const target = refundDetail;
                  setRefundDetail(null);
                  void handleRefundAction(target, true);
                }}
              >
                {actingRefundId === refundDetail.id ? 'Working…' : 'Approve refund'}
              </button>
            </div>
          ) : undefined
        }
      >
        {refundDetail ? (
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Listing</dt>
              <dd className="mt-1 text-foreground">
                {refundDetail.listingTitle ?? '—'}
                {refundDetail.listingId ? (
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    {refundDetail.listingId}
                  </span>
                ) : null}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Buyer</dt>
              <dd className="mt-1 text-foreground">{refundDetail.buyerEmail ?? '—'}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Amount</dt>
              <dd className="mt-1 font-medium text-foreground">
                {formatCurrency(refundDetail.amount, refundDetail.currency)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Reason</dt>
              <dd className="mt-1 whitespace-pre-wrap text-foreground">
                {refundDetail.reason?.trim() || 'No reason provided'}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Payment</dt>
              <dd className="mt-1 text-foreground">
                {refundDetail.receiptNumber ?? formatAdminRecordRef(refundDetail.paymentId)}
                {refundDetail.paymentStatus ? (
                  <span className="mt-0.5 block capitalize text-xs text-muted-foreground">
                    Status: {refundDetail.paymentStatus.replace(/_/g, ' ')}
                  </span>
                ) : null}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Requested</dt>
              <dd className="mt-1 text-foreground">{formatDateTime(refundDetail.createdAt)}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Refund ID</dt>
              <dd className="mt-1 font-mono text-xs text-muted-foreground">{refundDetail.id}</dd>
            </div>
          </dl>
        ) : null}
      </Dialog>
      <ReasonPromptDialog
        open={rejectRefundTarget !== null}
        elevated
        title="Reject refund request"
        description={
          rejectRefundTarget
            ? `Reject the refund for ${rejectRefundTarget.listingTitle ?? 'this listing'} (${formatCurrency(rejectRefundTarget.amount, rejectRefundTarget.currency)}).`
            : undefined
        }
        label="Rejection reason"
        presets={REFUND_REJECT_REASON_PRESETS}
        detailLabel="More detail for the buyer"
        detailPlaceholder="Optional — anything else the buyer should know…"
        confirmLabel="Reject refund"
        variant="destructive"
        required
        loading={actingRefundId === rejectRefundTarget?.id}
        onConfirm={(reason) => {
          if (!rejectRefundTarget) return;
          const target = rejectRefundTarget;
          setRejectRefundTarget(null);
          void handleRefundAction(target, false, reason || undefined);
        }}
        onClose={() => {
          if (actingRefundId === null) setRejectRefundTarget(null);
        }}
      />
    </DashboardPageShell>
  );
}

export function AdminModerationPage({ role }: { role: AdminServiceRole }) {
  const feedback = useAppFeedback();
  const [actingReportId, setActingReportId] = useState<string | null>(null);
  const [moderationPrompt, setModerationPrompt] = useState<{
    report: ModerationReport;
    actionType: 'warn' | 'delete_listing' | 'suspend';
  } | null>(null);

  const fetchReports = useCallback(
    (page: number, limit: number) => adminService.listModerationReports(role, { page, limit }),
    [role],
  );

  const {
    page,
    setPage,
    data: reports,
    meta,
    loading,
    error,
    totalPages,
    reload,
  } = usePaginatedQuery({ fetcher: fetchReports });

  async function handleModerationAction(notes: string) {
    if (!moderationPrompt) return;
    const { report, actionType } = moderationPrompt;
    setActingReportId(report.id);
    try {
      await adminService.takeModerationAction(role, report.id, {
        actionType,
        ...(actionType === 'suspend' ? { suspensionDuration: 'days_7' as const } : {}),
        ...(notes ? { notes } : {}),
        ...(actionType === 'warn' && notes ? { warnMessage: notes } : {}),
        ...(actionType === 'delete_listing' ? { autoHideListing: true } : {}),
      });
      feedback.success('Moderation action recorded', `Report ${compactUuid(report.id)} updated.`);
      setModerationPrompt(null);
      await reload();
    } catch (err) {
      feedback.error(
        'Failed to take moderation action',
        err instanceof Error ? err.message : 'Please try again.',
      );
    } finally {
      setActingReportId(null);
    }
  }

  const rows = reports.map((report) => {
    const isActing = actingReportId === report.id;
    const canAct = report.status === 'pending';

    return [
      <TableIdentityCell
        key={`${report.id}-id`}
        title={report.reason}
        meta={`${compactUuid(report.id)} · ${moderationReportTarget(report)}`}
      />,
      capitalize(report.status.replace(/_/g, ' ')),
      <div key={report.id} className="flex flex-wrap gap-2">
        <IconActionGroup>
          <IconActionButton
            icon="alert-triangle"
            label={isActing ? 'Working…' : 'Warn user'}
            disabled={!canAct || isActing}
            onClick={() => setModerationPrompt({ report, actionType: 'warn' })}
          />
          {report.listingId && (
            <IconActionButton
              icon="trash"
              label="Remove listing"
              variant="danger"
              disabled={!canAct || isActing}
              onClick={() => setModerationPrompt({ report, actionType: 'delete_listing' })}
            />
          )}
          <IconActionButton
            icon="user-minus"
            label="Suspend user"
            variant="danger"
            disabled={!canAct || isActing}
            onClick={() => setModerationPrompt({ report, actionType: 'suspend' })}
          />
        </IconActionGroup>
      </div>,
    ];
  });

  return (
    <DashboardPageShell
      title="Moderation"
      description="Handle reports, appeals, and content enforcement."
      loading={loading}
      error={error}
      empty={!loading && !error && rows.length === 0}
      emptyPreserveFilters
      emptyTitle="No reports found"
      emptyDescription="Open moderation reports will appear here when users submit them."
    >
      <Card>
        <DashboardTableBody
          isEmpty={rows.length === 0}
          emptyTitle="No reports found"
          emptyDescription="Open moderation reports will appear here when users submit them."
        >
          <DataTable columns={['Report', 'Status', 'Actions']} rows={rows} />
          <AdminTableFooter
            page={page}
            totalPages={totalPages}
            total={meta.total}
            onPageChange={setPage}
          />
        </DashboardTableBody>
      </Card>
      <ReasonPromptDialog
        open={moderationPrompt != null}
        elevated
        title={
          moderationPrompt?.actionType === 'warn'
            ? 'Warn user'
            : moderationPrompt?.actionType === 'delete_listing'
              ? 'Remove listing?'
              : 'Suspend user'
        }
        description={
          moderationPrompt?.actionType === 'delete_listing'
            ? `This permanently hides the listing from buyers for report ${compactUuid(moderationPrompt.report.id)}. Confirm only if you are sure.`
            : moderationPrompt
              ? `Add notes for report ${compactUuid(moderationPrompt.report.id)}.`
              : undefined
        }
        label="Moderation reason"
        presets={MODERATION_ACTION_REASON_PRESETS}
        detailLabel="Notes"
        detailPlaceholder="Optional — extra context for the audit trail…"
        confirmLabel={
          moderationPrompt?.actionType === 'delete_listing'
            ? 'Remove listing'
            : 'Confirm action'
        }
        variant={moderationPrompt?.actionType === 'warn' ? 'default' : 'destructive'}
        required
        loading={actingReportId === moderationPrompt?.report.id}
        onConfirm={(notes) => void handleModerationAction(notes)}
        onClose={() => {
          if (actingReportId === null) setModerationPrompt(null);
        }}
      />
    </DashboardPageShell>
  );
}

export function AdminReportsPage({ role }: { role: AdminServiceRole }) {
  const [rows, setRows] = useState<Array<Array<React.ReactNode>>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    void adminService
      .listModerationReports(role)
      .then((result) => {
        if (cancelled) return;
        setRows(
          result.data.map((report) => [
            `${report.reason} · ${compactUuid(report.id)}`,
            capitalize(report.status.replace(/_/g, ' ')),
            moderationReportTarget(report),
          ]),
        );
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [role]);

  return (
    <DashboardPageShell
      title="Reports"
      description="User and listing reports submitted to moderation."
      loading={loading}
      error={error}
      empty={!loading && !error && rows.length === 0}
      emptyTitle="No reports found"
    >
      <Card>
        <DataTable columns={['Report', 'Status', 'Target']} rows={rows} />
      </Card>
    </DashboardPageShell>
  );
}

export function AdminAuditLogPage({ role }: { role: AdminServiceRole }) {
  const fetchLogs = useCallback(
    (page: number, limit: number) => adminService.listAuditLogs(role, { page, limit }),
    [role],
  );

  const { page, setPage, data, meta, loading, error, totalPages } = usePaginatedQuery({
    fetcher: fetchLogs,
  });

  const isSuperAdmin = role === 'SUPER_ADMIN';
  const superAdminRows =
    isSuperAdmin &&
    data.map((entry) => {
      const event = entry as SuperAdminActivityEvent;
      return [
        event.eventLabel || formatActivityEventType(event),
        formatActivitySource(event.source),
        formatActivityDetail(event),
        formatDateTime(event.createdAt),
      ];
    });

  return (
    <DashboardPageShell
      title="Audit Log"
      description="Review privileged actions and system audit trails."
      loading={loading}
      error={error}
      empty={!loading && !error && data.length === 0}
      emptyTitle="No audit entries"
    >
      {isSuperAdmin && superAdminRows ? (
        <>
          <Card title="Privileged activity trail">
            <DataTable
              columns={['Event', 'Source', 'Details', 'When']}
              rows={superAdminRows}
            />
          </Card>
          <AdminTableFooter
            page={page}
            totalPages={totalPages}
            total={meta.total}
            onPageChange={setPage}
          />
        </>
      ) : (
        <Card title="Audit trail">
          <pre className="max-h-96 overflow-auto rounded-lg bg-[hsl(var(--dashboard-sidebar-active)/0.35)] p-4 text-xs text-[hsl(var(--dashboard-main-fg))]">
            {JSON.stringify(data, null, 2)}
          </pre>
        </Card>
      )}
    </DashboardPageShell>
  );
}

export function AdminNotificationDeliveryLogsPage({ role }: { role: AdminServiceRole }) {
  const fetchLogs = useCallback(
    (page: number, limit: number) => adminService.listNotificationLogs(role, { page, limit }),
    [role],
  );

  const { page, setPage, data: logs, meta, loading, error, totalPages } = usePaginatedQuery({
    fetcher: fetchLogs,
  });

  const rows = logs.map((log) => [
    <TableIdentityCell
      key={`${log.id}-title`}
      title={log.notificationTitle ?? 'System notification'}
      meta={
        <>
          {log.recipientLabel ?? '—'}
          {' · '}
          {formatNotificationChannelLabel(log.channel)}
          {log.notificationType ? ` · ${formatNotificationTypeLabel(log.notificationType)}` : ''}
        </>
      }
    />,
    <NotificationDeliveryStatusBadge key={`${log.id}-status`} status={log.status} />,
    log.attempts > 1 ? `${log.attempts} attempts` : '1 attempt',
    formatDateTime(log.createdAt),
  ]);

  return (
    <DashboardPageShell
      title="Notifications"
      description="Recent deliveries across in-app, email, and push channels."
      loading={loading}
      error={error}
      empty={!loading && !error && rows.length === 0}
      emptyTitle="No deliveries yet"
      emptyDescription="Notification delivery attempts will appear here once users receive messages."
    >
      <Card>
        <DataTable
          columns={['Notification', 'Status', 'Attempts', 'Sent']}
          rows={rows}
        />
        <AdminTableFooter
          page={page}
          totalPages={totalPages}
          total={meta.total}
          onPageChange={setPage}
        />
      </Card>
    </DashboardPageShell>
  );
}

export { AdminSearchPage } from '@/components/admin/search/admin-search-health-page';
export {
  AdminModerationInsightsPage,
  AdminAnalyticsPage,
} from '@/components/admin/analytics/admin-moderation-analytics-page';
export { AdminPlatformMetricsPage } from '@/components/admin/analytics/admin-platform-metrics-page';

export function SuperAdminAdminsPage() {
  const [rows, setRows] = useState<Array<Array<React.ReactNode>>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    void adminService
      .listAdmins()
      .then((result) => {
        if (cancelled) return;
        setRows(
          result.data.map((admin) => [
            admin.displayName ?? admin.email,
            admin.email,
            admin.role,
            admin.status,
          ]),
        );
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <DashboardPageShell
      title="Admins"
      description="Pending invitations are on the Invitations page. Active panel operators are listed below."
      loading={loading}
      error={error}
      empty={!loading && !error && rows.length === 0}
      emptyTitle="No admins found"
    >
      <Card>
        <DataTable columns={['Name', 'Email', 'Role', 'Status']} rows={rows} />
      </Card>
    </DashboardPageShell>
  );
}

export function AdminRbacPage({ role }: { role: AdminServiceRole }) {
  return (
    <DashboardPageShell
      title="Roles & Permissions"
      description="Define who can do what — create roles and assign permissions across the platform."
    >
      <AdminRbacManager role={role} />
    </DashboardPageShell>
  );
}

export function SuperAdminSettingsPage() {
  const feedback = useAppFeedback();
  const [activeTab, setActiveTab] = useState<'governance' | 'email'>('governance');
  const [governanceStatus, setGovernanceStatus] = useState<PlatformGovernanceStatus | null>(null);
  const [governanceDraft, setGovernanceDraft] = useState<PlatformGovernanceSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminService.getPlatformGovernanceStatus();
      setGovernanceStatus(data);
      setGovernanceDraft(data.settings);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load settings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleGovernanceSave(event: React.FormEvent) {
    event.preventDefault();
    if (!governanceDraft) return;
    setSaving(true);
    setError(null);
    try {
      const updated = await adminService.updatePlatformGovernanceSettings(governanceDraft);
      setGovernanceStatus(updated);
      setGovernanceDraft(updated.settings);
      feedback.success('Platform settings saved');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save platform settings');
    } finally {
      setSaving(false);
    }
  }

  return (
    <DashboardPageShell
      title="Platform settings"
      description="Configure platform governance and transactional email delivery."
      loading={loading}
      error={error}
      empty={!loading && !error && !governanceStatus}
      emptyTitle="Settings unavailable"
    >
      {governanceStatus && governanceDraft && (
        <>
          <DashboardSectionTabs
            items={[
              { id: 'governance', label: 'Platform governance' },
              { id: 'email', label: 'Transactional email' },
            ]}
            activeId={activeTab}
            onChange={(id) => setActiveTab(id as 'governance' | 'email')}
          />
          {activeTab === 'governance' && (
            <AdminPlatformGovernanceCard
              status={governanceStatus}
              draft={governanceDraft}
              saving={saving}
              error={error}
              onDraftChange={setGovernanceDraft}
              onSave={(e) => void handleGovernanceSave(e)}
            />
          )}
          {activeTab === 'email' && <AdminEmailSettingsCard />}
        </>
      )}
    </DashboardPageShell>
  );
}
