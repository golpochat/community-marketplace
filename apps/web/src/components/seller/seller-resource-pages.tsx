"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import type {
  Listing,
  ListingDeliverySelection,
  ListingReviewContext,
  PendingReviewItem,
  SellerVerificationStatus,
} from "@community-marketplace/types";
import { SELLER_VERIFICATION_MESSAGES } from "@community-marketplace/types";
import {
  COMMERCE_PUBLIC_COPY,
  formatCurrency,
  formatListedAgo,
  formatLocationLabel,
  formatUpdatedAgo,
  listingHasSale,
  resolveListingListedAt,
  type ListingSaleCloseChannel,
} from "@community-marketplace/utils";
import {
  IRISH_MOBILE_VALIDATION_MESSAGE,
  normalizeIrishPhoneToE164,
} from "@community-marketplace/validation";
import {
  Card,
  formatExpiredAgo,
  formatExpiresIn,
  ListingStatusBadge,
  TruncatedText,
} from "@community-marketplace/ui-dashboard";
import { Button, cn, useAppFeedback } from "@community-marketplace/ui";

import {
  DashboardPageShell,
  DataTable,
} from "@/components/dashboard/async-resource";
import {
  DashboardClearFiltersButton,
  DashboardTableBody,
} from "@/components/dashboard/dashboard-filtered-empty-state";
import { ListingMediaImage } from "@/components/listings/listing-media-image";
import { IrishMobilePrefixTooltip } from "@/components/forms/irish-mobile-prefix-tooltip";
import {
  DEFAULT_RENEW_PACKAGE,
  ListingSellerActions,
  type SellerListingAction,
} from "@/components/seller/listing-seller-actions";
import { ListingPackageDialog } from "@/components/seller/listing-package-dialog";
import { ListingBoostDialog } from "@/components/seller/listing-boost-dialog";
import { ListingFeaturedDialog } from "@/components/seller/listing-featured-dialog";
import { MarkSoldDialog } from "@/components/seller/mark-sold-dialog";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import {
  ListingShareSuccessPanel,
  type ListingShareSuccessContext,
} from "@/components/seller/listing-share-success-panel";
import { BoostedBadge } from "@/components/listings/boosted-badge";
import { FeaturedBadge } from "@/components/listings/featured-badge";
import { LISTING_PACKAGE_OPTIONS } from "@/lib/listing-package-options";
import { buildListingPath } from "@/lib/listing-slug";
import {
  listingNeedsAttentionRowTone,
  partitionSellerListings,
  type SellerListingsBucket,
} from "@/lib/seller-listings-buckets";
import { ListingReviewThread } from "@/components/dashboard/listing-review-thread";
import { SellerConnectBanner } from "@/components/seller/seller-connect-banner";
import { SellerPendingReservesPanel } from "@/components/seller/seller-pending-reserves-panel";
import { CreateListingButton } from "@/components/seller/create-listing-button";
import { SellerVerificationBanner } from "@/components/seller/seller-verification-banner";
import { SellerVerificationModal } from "@/components/seller/seller-verification-modal";
import { VerificationProgressBar } from "@/components/seller/verification";
import { VerificationBanner } from "@/components/seller/verification";
import {
  isListingCreationBlocked,
  isSellerVerified,
  listingGateBlockMessage,
  listingGateTitle,
  useSellerListingGate,
} from "@/hooks/use-seller-listing-gate";
import { useSellerStoreData } from "@/hooks/use-seller-store-data";
import { WEB_APP_ROUTES } from "@/lib/rbac-routes";
import {
  ListingFormRouter,
  type SellerCategoryOption,
} from "@/components/seller/listing-form-router";
import { ListingSubmitOverlay } from "@/components/seller/listing-submit-overlay";
import {
  type ListingFormData,
} from "@/components/seller/listing-form";
import type { VehicleFormData } from "@/components/seller/vehicle-listing-form";
import {
  clearGenericListingDraft,
  clearGenericListingEditDraft,
  clearVehicleListingDraft,
  clearVehicleListingEditDraft,
} from "@/lib/listing-form-draft";
import type { ListingWizardSubmitIntent, ListingProgressSaveResult } from "@/lib/listing-wizard-submit";
import { buildVehicleDeliverySelections } from "@/components/seller/vehicle-delivery.helpers";
import {
  buildVehicleListingCreatePayload,
  buildVehicleListingUpdatePayload,
  vehicleFormDataFromListing,
} from "@/lib/vehicle-listing-payload";
import { resolveIrelandListingGeo } from "@/lib/ireland-locations";
import { isVehicleCategory } from "@/lib/vehicle-catalog";
import { selectionsFromDeliveryState } from "@/components/seller/delivery-options-section";
import { useAuth } from "@/hooks/use-auth";
import { deliveryService } from "@/services/delivery.service";
import {
  formPricingFromFields,
  pricingService,
} from "@/services/pricing.service";
import { titleAmendService } from "@/services/title-amend.service";
import { sellerService } from "@/services/marketplace.service";
import { monetizationService } from "@/services/monetization.service";
import { sellerVerificationService } from "@/services/seller-verification.service";
import { aiMarketingService } from "@/services/ai-marketing.service";
import { ApiClientError } from "@/lib/api-client";
import {
  USER_FACING_ERRORS,
  userFacingErrorMessage,
} from "@/lib/user-facing-error";
import { listingsService } from "@/services/listings.service";
import { ReviewBuyerPromptDialog } from "@/components/trust/review-buyer-prompt-dialog";
import { trustService } from "@/services/trust.service";

type SellerFormError = {
  message: string;
  policyUrl?: string;
};

function sellerFormErrorFromUnknown(err: unknown, fallback: string): SellerFormError {
  return {
    message: userFacingErrorMessage(err, fallback),
    policyUrl: err instanceof ApiClientError ? err.policyUrl : undefined,
  };
}

function SellerFormErrorBanner({ error }: { error: SellerFormError | null }) {
  if (!error) return null;
  return (
    <p className="mb-4 text-sm text-destructive">
      {error.message}
      {error.policyUrl ? (
        <>
          {" "}
          <Link
            href={error.policyUrl}
            className="font-medium underline underline-offset-2"
            target="_blank"
            rel="noopener noreferrer"
          >
            Review Prohibited Items Policy
          </Link>
        </>
      ) : null}
    </p>
  );
}

function buildListingCreatePayload(
  data: ListingFormData,
  categories: Array<{ id: string; name: string }>,
  deliverySelections: ListingDeliverySelection[],
) {
  const categoryId = data.categoryId || categories[0]?.id;
  if (!categoryId) {
    throw new Error(USER_FACING_ERRORS.categoriesUnavailable);
  }
  const salePrice = Number(data.salePrice);
  const originalPrice = data.originalPrice.trim()
    ? Number(data.originalPrice)
    : undefined;
  const geo = resolveIrelandListingGeo(data.location);
  if (!geo) {
    throw new Error("Select a county and town/area for the listing location.");
  }
  return {
    title: data.title.trim(),
    description: data.description.trim(),
    price: salePrice,
    salePrice,
    originalPrice: originalPrice ?? null,
    currency: "EUR",
    categoryId,
    condition: data.condition,
    location: {
      label: geo.label,
      latitude: geo.latitude,
      longitude: geo.longitude,
    },
    deliverySelections: deliverySelections.map((s) => ({
      deliveryOptionId: s.deliveryOptionId,
      customLabel: s.customLabel,
      customPrice: s.customPrice,
    })),
    status: "draft" as const,
    reserveWindowHours: data.reserveWindowHours,
    ...(data.storeId ? { storeId: data.storeId } : {}),
  };
}

function buildListingUpdatePayload(
  data: ListingFormData,
  categories: Array<{ id: string; name: string }>,
  deliverySelections: ListingDeliverySelection[],
  includeDelivery: boolean,
  includePricing: boolean,
  includeTitle = true,
) {
  const payload = buildListingCreatePayload(
    data,
    categories,
    deliverySelections,
  );
  const { status: _status, ...rest } = payload;
  const result: Record<string, unknown> = { ...rest };
  if (!includeDelivery) {
    delete result.deliverySelections;
  }
  if (!includePricing) {
    delete result.price;
    delete result.salePrice;
    delete result.originalPrice;
  }
  if (!includeTitle) {
    delete result.title;
  }
  return result;
}

function rememberListingWizardStep(listingId: string, step: string) {
  if (typeof window === "undefined") return;
  const url = `/account/listings/${listingId}/edit?step=${step}`;
  window.history.replaceState(window.history.state, "", url);
}

function listingAllowsProgressWrite(status: string | null | undefined): boolean {
  return (
    status === "draft" ||
    status === "rejected" ||
    status === "pending_review"
  );
}

const STATUS_FILTER_OPTIONS = [
  { value: "", label: "All" },
  { value: "draft", label: "Draft" },
  { value: "pending_review", label: "Pending review" },
  { value: "flagged", label: "Flagged" },
  { value: "under_investigation", label: "Under investigation" },
  { value: "active", label: "Live" },
  { value: "reserved", label: "Reserved" },
  { value: "paused", label: "Paused" },
  { value: "expired", label: "Expired" },
  { value: "sold", label: "Sold" },
  { value: "ended", label: "Ended" },
  { value: "rejected", label: "Rejected" },
  { value: "removed", label: "Removed" },
  { value: "suspended_seller", label: "Seller suspended" },
] as const;

function SellerListingPriceLine({ listing }: { listing: Listing }) {
  const currency = listing.currency;
  const hasSale = listingHasSale(
    listing.originalPrice,
    listing.salePrice,
    listing.discountPercent,
  );

  if (!hasSale || listing.originalPrice == null || listing.salePrice == null) {
    return (
      <span className="whitespace-nowrap font-medium text-[hsl(var(--dashboard-main-fg))]">
        {formatCurrency(listing.price, currency)}
      </span>
    );
  }

  const savings = Math.round((listing.originalPrice - listing.salePrice) * 100) / 100;

  return (
    <span className="inline-flex items-baseline gap-x-2 whitespace-nowrap">
      <span className="font-medium text-[hsl(var(--dashboard-main-fg))]">
        {formatCurrency(listing.salePrice, currency)}
      </span>
      <span className="text-xs text-[hsl(var(--dashboard-sidebar-muted))] line-through">
        {formatCurrency(listing.originalPrice, currency)}
      </span>
      {savings > 0 ? (
        <span className="text-xs font-medium text-[hsl(var(--brand-accent))]">
          save {formatCurrency(savings, currency)}
        </span>
      ) : null}
    </span>
  );
}

function SellerListingThumb({ listing }: { listing: Listing }) {
  const cover = listing.images[0];

  return (
    <div className="h-12 w-12 overflow-hidden">
      <ListingMediaImage
        image={cover}
        variant="tiny"
        alt={listing.title}
        rounded="md"
        className="aspect-square h-12 w-12"
      />
    </div>
  );
}

function sellerListingRowClass(status: Listing["status"]): string {
  const tone = listingNeedsAttentionRowTone(status);
  if (tone === "draft") {
    return "border-l-4 border-l-amber-500 bg-amber-50/50";
  }
  if (tone === "review") {
    return "border-l-4 border-l-sky-500 bg-sky-50/40";
  }
  if (tone === "alert") {
    return "border-l-4 border-l-red-400 bg-red-50/40";
  }
  return "";
}

function listingAttentionNote(listing: Listing): string | null {
  if (
    (listing.status === "active" || listing.status === "paused") &&
    listing.expiresAt
  ) {
    return formatExpiresIn(listing.expiresAt);
  }
  if (listing.status === "expired" && listing.expiresAt) {
    return formatExpiredAgo(listing.expiresAt);
  }
  if (listing.status === "removed" && listing.removalReason) {
    return listing.removalReason;
  }
  if (listing.status === "rejected" && listing.rejectionReason) {
    return listing.rejectionReason;
  }
  if (
    (listing.status === "flagged" ||
      listing.status === "under_investigation" ||
      listing.status === "pending_review") &&
    listing.moderationNotes
  ) {
    return listing.moderationNotes;
  }
  if (listing.status === "suspended_seller") {
    return "Unavailable while your seller account is suspended.";
  }
  if (listing.status === "draft") {
    return "Not visible to buyers yet";
  }
  return null;
}

function SellerListingsBucketChip({
  active,
  label,
  count,
  onClick,
}: {
  active: boolean;
  label: string;
  count?: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors",
        active
          ? "border-[hsl(var(--dashboard-accent))] bg-[hsl(var(--dashboard-accent)/0.12)] text-[hsl(var(--dashboard-main-fg))]"
          : "border-[hsl(var(--dashboard-sidebar-border))] text-[hsl(var(--dashboard-sidebar-muted))] hover:bg-[hsl(var(--dashboard-sidebar-active)/0.35)] hover:text-[hsl(var(--dashboard-main-fg))]",
      )}
      aria-pressed={active}
    >
      {label}
      {typeof count === "number" ? (
        <span
          className={cn(
            "rounded-full px-1.5 py-0.5 text-xs tabular-nums",
            active
              ? "bg-[hsl(var(--dashboard-accent))] text-white"
              : "bg-[hsl(var(--dashboard-sidebar-active))] text-[hsl(var(--dashboard-main-fg))]",
          )}
        >
          {count}
        </span>
      ) : null}
    </button>
  );
}

export function SellerListingsPage() {
  const router = useRouter();
  const feedback = useAppFeedback();
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<{
    message: string;
    listingId?: string;
  } | null>(null);
  const [actionId, setActionId] = useState<string | null>(null);
  const [bucketFilter, setBucketFilter] = useState<SellerListingsBucket>("all");
  const [statusFilter, setStatusFilter] = useState("");
  const [storeFilter, setStoreFilter] = useState("");
  const [showGateModal, setShowGateModal] = useState(false);
  const hasLoadedOnceRef = useRef(false);
  const { stores } = useSellerStoreData();
  const showStoreFilter = stores.length > 1;
  const { tooltip: listingGateMessage, duplicateBlocked, suspended: sellerSuspended, blockMessage: sellerBlockMessage, status: sellerVerificationStatus } =
    useSellerListingGate();
  const [packageDialog, setPackageDialog] = useState<{
    listingId: string;
    mode: "renew";
  } | null>(null);
  const [boostDialogListingId, setBoostDialogListingId] = useState<string | null>(null);
  const [featuredDialogListingId, setFeaturedDialogListingId] = useState<string | null>(null);
  const [soldListingId, setSoldListingId] = useState<string | null>(null);
  const [availableListingId, setAvailableListingId] = useState<string | null>(null);
  const [deleteListingId, setDeleteListingId] = useState<string | null>(null);
  const [boostsEnabled, setBoostsEnabled] = useState(true);
  const [featuredEnabled, setFeaturedEnabled] = useState(true);

  const renewPackageOptions = LISTING_PACKAGE_OPTIONS.filter(
    (option) => option.value === "FREE",
  );

  const load = useCallback(async () => {
    // Status/bucket filters are client-side only. Network reloads (store filter,
    // after actions) soft-refresh so filters + table chrome stay mounted.
    if (hasLoadedOnceRef.current) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);
    try {
      const result = await sellerService.getListings(
        1,
        100,
        undefined,
        storeFilter || undefined,
      );
      setListings(result.data);
      hasLoadedOnceRef.current = true;
      const sampleId = result.data[0]?.id;
      if (sampleId) {
        const [boostCatalog, featuredCatalog] = await Promise.all([
          monetizationService.getBoostCatalog(sampleId).catch(() => null),
          monetizationService.getFeaturedCatalog(sampleId).catch(() => null),
        ]);
        if (boostCatalog) setBoostsEnabled(boostCatalog.boostsEnabled);
        if (featuredCatalog) setFeaturedEnabled(featuredCatalog.featuredEnabled);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load listings");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [storeFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  const partitioned = useMemo(
    () => partitionSellerListings(listings),
    [listings],
  );

  const visibleSections = useMemo(() => {
    const matchesStatus = (listing: Listing) =>
      !statusFilter || listing.status === statusFilter;

    const attention = partitioned.attention.filter(matchesStatus);
    const live = partitioned.live.filter(matchesStatus);
    const other = partitioned.other.filter(matchesStatus);

    if (bucketFilter === "attention") {
      return { attention, live: [] as Listing[], other: [] as Listing[] };
    }
    if (bucketFilter === "live") {
      return { attention: [] as Listing[], live, other: [] as Listing[] };
    }
    return { attention, live, other };
  }, [bucketFilter, partitioned, statusFilter]);

  const visibleCount =
    visibleSections.attention.length +
    visibleSections.live.length +
    visibleSections.other.length;

  const hasClientFilters =
    bucketFilter !== "all" || Boolean(statusFilter) || Boolean(storeFilter);

  function clearListingFilters() {
    setBucketFilter("all");
    setStatusFilter("");
    setStoreFilter("");
  }

  async function runAction(listingId: string, action: SellerListingAction) {
    setActionId(listingId);
    setError(null);
    setActionNotice(null);
    try {
      switch (action) {
        case "submit":
          {
            const target = listings.find((item) => item.id === listingId);
            if (!target?.images?.length) {
              throw new Error(
                "Add at least one photo before submitting this listing for review.",
              );
            }
            const submitted = await sellerService.submitForReview(listingId);
            if (submitted.data?.status === "flagged") {
              feedback.success(
                "Held for review",
                submitted.data.moderationNotes?.trim() ||
                  "An admin will check this car before it can be listed.",
              );
            } else {
              feedback.success(
                "Submitted for review",
                "Open the listing to prepare share captions while you wait for approval.",
              );
            }
          }
          break;
        case "cancel-review":
          await sellerService.cancelReview(listingId);
          break;
        case "pause":
          await sellerService.pauseListing(listingId);
          break;
        case "resume":
          await sellerService.resumeListing(listingId);
          break;
        case "sold":
          setActionId(null);
          setSoldListingId(listingId);
          return;
        case "available":
          setActionId(null);
          setAvailableListingId(listingId);
          return;
        case "end": {
          const target = listings.find((item) => item.id === listingId);
          await sellerService.endListing(listingId);
          if (
            target?.status === "flagged" ||
            target?.status === "under_investigation"
          ) {
            feedback.success(
              "Listing withdrawn",
              "It stays in your history and is off the review queue.",
            );
          }
          break;
        }
        case "renew":
          setActionId(null);
          setPackageDialog({ listingId, mode: "renew" });
          return;
        case "upgrade":
          setActionId(null);
          setBoostDialogListingId(listingId);
          return;
        case "feature":
          setActionId(null);
          setFeaturedDialogListingId(listingId);
          return;
        case "duplicate": {
          const dup = await sellerService.duplicateListing(listingId);
          if (dup.data?.id) {
            router.push(`/account/listings/${dup.data.id}/edit?duplicated=1`);
            return;
          }
          break;
        }
        case "delete":
          setActionId(null);
          setDeleteListingId(listingId);
          return;
        default:
          break;
      }
      await load();
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 403) {
        setShowGateModal(true);
      }
      setActionNotice({
        message: err instanceof Error ? err.message : "Action failed",
        listingId,
      });
    } finally {
      setActionId(null);
    }
  }

  async function handleDeleteConfirm() {
    if (!deleteListingId) return;
    const listingId = deleteListingId;
    setActionId(listingId);
    setError(null);
    setActionNotice(null);
    try {
      await sellerService.deleteListing(listingId);
      setDeleteListingId(null);
      feedback.success("Listing deleted", "It has been removed from your listings.");
      await load();
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 403) {
        setShowGateModal(true);
      }
      setActionNotice({
        message: err instanceof Error ? err.message : "Failed to delete listing",
        listingId,
      });
    } finally {
      setActionId(null);
    }
  }

  async function handleSoldConfirm(closeChannel: ListingSaleCloseChannel) {
    if (!soldListingId) return;
    const listingId = soldListingId;
    setActionId(listingId);
    setError(null);
    setActionNotice(null);
    try {
      await sellerService.markListingSold(listingId, closeChannel);
      setSoldListingId(null);
      await load();
    } catch (err) {
      setActionNotice({
        message: err instanceof Error ? err.message : "Failed to mark listing as sold",
        listingId,
      });
    } finally {
      setActionId(null);
    }
  }

  async function handleAvailableConfirm() {
    if (!availableListingId) return;
    const listingId = availableListingId;
    setActionId(listingId);
    setError(null);
    setActionNotice(null);
    try {
      await sellerService.markListingAvailableAgain(listingId);
      setAvailableListingId(null);
      feedback.success(
        "Listing available again",
        "Buyers can see and message you about this listing.",
      );
      await load();
    } catch (err) {
      setActionNotice({
        message:
          err instanceof Error ? err.message : "Failed to mark listing as available",
        listingId,
      });
    } finally {
      setActionId(null);
    }
  }

  async function handlePackageConfirm(
    packageType: typeof DEFAULT_RENEW_PACKAGE,
  ) {
    if (!packageDialog) return;
    const { listingId } = packageDialog;
    setPackageDialog(null);
    setActionId(listingId);
    setError(null);
    setActionNotice(null);
    try {
      await sellerService.renewListing(listingId, packageType);
      await load();
    } catch (err) {
      setActionNotice({
        message: err instanceof Error ? err.message : "Action failed",
        listingId,
      });
    } finally {
      setActionId(null);
    }
  }

  return (
    <DashboardPageShell
      title="My Listings"
      description="Unfinished drafts stay under Needs attention so they are easy to spot."
      loading={loading}
      error={error}
      empty={!loading && !error && listings.length === 0}
      emptyPreserveFilters
      emptyTitle="No listings yet"
      emptyDescription="Create your first listing to start selling."
    >
      {actionNotice ? (
        <p className="mb-4 text-sm text-destructive" role="alert">
          {actionNotice.message}
          {actionNotice.listingId &&
          actionNotice.message.toLowerCase().includes("photo") ? (
            <>
              {" "}
              <Link
                href={`/account/listings/${actionNotice.listingId}/edit?step=photos`}
                className="font-medium underline underline-offset-2"
              >
                Add a photo
              </Link>
            </>
          ) : null}
        </p>
      ) : null}
      <SellerConnectBanner
        className="mb-4"
        listingPriceEur={listings.reduce((max, listing) => Math.max(max, listing.price ?? 0), 0)}
      />
      <SellerPendingReservesPanel onChanged={() => void load()} />
      <Card className={cn(refreshing && "opacity-80 transition-opacity")}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Listing groups">
              <SellerListingsBucketChip
                active={bucketFilter === "all" && !statusFilter}
                label="All"
                count={listings.length}
                onClick={() => {
                  setBucketFilter("all");
                  setStatusFilter("");
                }}
              />
              <SellerListingsBucketChip
                active={bucketFilter === "attention" && !statusFilter}
                label="Needs attention"
                count={partitioned.attention.length}
                onClick={() => {
                  setBucketFilter("attention");
                  setStatusFilter("");
                }}
              />
              <SellerListingsBucketChip
                active={bucketFilter === "live" && !statusFilter}
                label="Live"
                count={partitioned.live.length}
                onClick={() => {
                  setBucketFilter("live");
                  setStatusFilter("");
                }}
              />
              {refreshing ? (
                <span className="text-xs text-[hsl(var(--dashboard-sidebar-muted))]" role="status">
                  Updating…
                </span>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <select
                value={statusFilter}
                onChange={(e) => {
                  const next = e.target.value;
                  setStatusFilter(next);
                  if (!next) return;
                  if (
                    [
                      "draft",
                      "rejected",
                      "pending_review",
                      "flagged",
                      "under_investigation",
                    ].includes(next)
                  ) {
                    setBucketFilter("attention");
                  } else if (["active", "paused", "reserved"].includes(next)) {
                    setBucketFilter("live");
                  } else {
                    setBucketFilter("all");
                  }
                }}
                className="rounded-lg border border-[hsl(var(--dashboard-sidebar-border))] px-3 py-2 text-sm text-[hsl(var(--dashboard-main-fg))]"
                aria-label="Filter by status"
              >
                {STATUS_FILTER_OPTIONS.map((option) => (
                  <option key={option.value || "all"} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              {showStoreFilter ? (
                <select
                  value={storeFilter}
                  onChange={(e) => setStoreFilter(e.target.value)}
                  className="rounded-lg border border-[hsl(var(--dashboard-sidebar-border))] px-3 py-2 text-sm text-[hsl(var(--dashboard-main-fg))]"
                  aria-label="Filter by storefront"
                >
                  <option value="">All storefronts</option>
                  {stores.map((store) => (
                    <option key={store.id} value={store.id}>
                      {store.name}
                      {store.isPrimary ? " (primary)" : ""}
                    </option>
                  ))}
                </select>
              ) : null}
              {hasClientFilters ? (
                <DashboardClearFiltersButton onClick={clearListingFilters} />
              ) : null}
            </div>
          </div>
          <CreateListingButton label="Create listing" />
        </div>
        <DashboardTableBody
          isEmpty={visibleCount === 0}
          emptyTitle={
            hasClientFilters
              ? "No listings match this filter"
              : "No listings yet"
          }
          emptyDescription={
            hasClientFilters
              ? undefined
              : "Create your first listing to start selling."
          }
          hasActiveFilters={hasClientFilters}
          onClearFilters={clearListingFilters}
          emptyAction={
            hasClientFilters ? undefined : (
              <CreateListingButton label="Create listing" />
            )
          }
        >
          <div className="space-y-8">
            {(
              [
                {
                  key: "attention",
                  title: "Needs attention",
                  description:
                    "Drafts, rejected listings, and items waiting on review.",
                  rows: visibleSections.attention,
                },
                {
                  key: "live",
                  title: "Live",
                  description: "Listings buyers can see or that are paused/reserved.",
                  rows: visibleSections.live,
                },
                {
                  key: "other",
                  title: "Other",
                  description: "Sold, ended, expired, or removed listings.",
                  rows: visibleSections.other,
                },
              ] as const
            )
              .filter((section) => section.rows.length > 0)
              .map((section) => (
                <section key={section.key} className="space-y-3">
                  <div>
                    <h3 className="text-sm font-semibold text-[hsl(var(--dashboard-main-fg))]">
                      {section.title}{" "}
                      <span className="font-normal text-[hsl(var(--dashboard-sidebar-muted))]">
                        ({section.rows.length})
                      </span>
                    </h3>
                    <p className="text-xs text-[hsl(var(--dashboard-sidebar-muted))]">
                      {section.description}
                    </p>
                  </div>
                  <ul className="space-y-3 lg:hidden">
                    {section.rows.map((listing) => {
                      const note = listingAttentionNote(listing);
                      return (
                        <li
                          key={listing.id}
                          className={cn(
                            "rounded-lg border border-[hsl(var(--dashboard-sidebar-border))] p-3",
                            sellerListingRowClass(listing.status),
                          )}
                        >
                          <div className="flex gap-3">
                            <Link
                              href={buildListingPath(listing)}
                              className="shrink-0"
                              aria-label={`View listing: ${listing.title}`}
                            >
                              <SellerListingThumb listing={listing} />
                            </Link>
                            <div className="min-w-0 flex-1 space-y-1">
                              <Link
                                href={buildListingPath(listing)}
                                className="block font-medium text-[hsl(var(--dashboard-accent))] underline-offset-2 hover:underline"
                              >
                                {listing.title}
                              </Link>
                              <SellerListingPriceLine listing={listing} />
                              <ListingStatusBadge status={listing.status} />
                              {note ? (
                                <p className="text-xs text-[hsl(var(--dashboard-sidebar-muted))]">
                                  {note}
                                </p>
                              ) : null}
                            </div>
                          </div>
                          <div className="mt-3">
                            <ListingSellerActions
                              layout="icons"
                              listing={listing}
                              actionId={actionId}
                              onAction={(id, action) => void runAction(id, action)}
                              listingActionsBlocked={sellerSuspended}
                              listingActionsBlockedReason={sellerBlockMessage}
                              duplicateBlocked={duplicateBlocked}
                              duplicateBlockedReason={listingGateMessage}
                              sellerVerified={isSellerVerified(
                                sellerVerificationStatus?.sellerStatus,
                              )}
                              boostsEnabled={boostsEnabled}
                              featuredEnabled={featuredEnabled}
                            />
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                  <div className="hidden w-full overflow-x-auto rounded-lg border border-[hsl(var(--dashboard-sidebar-border))] lg:block">
                    <table className="w-full min-w-[48rem] divide-y divide-[hsl(var(--dashboard-sidebar-border))] text-sm">
                      <thead>
                        <tr className="bg-[hsl(var(--dashboard-sidebar-active)/0.35)] text-left text-[hsl(var(--dashboard-main-fg))]">
                          <th className="w-px whitespace-nowrap px-3 py-2 font-medium">Photo</th>
                          <th className="px-3 py-2 font-medium">Title</th>
                          <th className="w-px whitespace-nowrap px-3 py-2 font-medium">Storefront</th>
                          <th className="w-px whitespace-nowrap px-3 py-2 font-medium">Price</th>
                          <th className="w-px whitespace-nowrap px-3 py-2 font-medium">Status</th>
                          <th className="w-px whitespace-nowrap px-3 py-2 font-medium">Listed</th>
                          <th className="w-px whitespace-nowrap px-3 py-2 font-medium">Views</th>
                          <th className="w-px whitespace-nowrap px-3 py-2 font-medium">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[hsl(var(--dashboard-sidebar-border))]">
                        {section.rows.map((listing) => (
                          <tr
                            key={listing.id}
                            className={sellerListingRowClass(listing.status)}
                          >
                            <td className="w-px whitespace-nowrap px-3 py-2">
                              <Link
                                href={buildListingPath(listing)}
                                className="inline-flex"
                                aria-label={`View listing: ${listing.title}`}
                              >
                                <SellerListingThumb listing={listing} />
                              </Link>
                            </td>
                            <td className="px-3 py-2 font-medium text-[hsl(var(--dashboard-main-fg))]">
                              <div className="flex flex-wrap items-center gap-2">
                                <Link
                                  href={buildListingPath(listing)}
                                  className="min-w-0 text-[hsl(var(--dashboard-accent))] underline-offset-2 hover:underline"
                                >
                                  <TruncatedText
                                    text={listing.title}
                                    maxLength={160}
                                    className="max-w-none"
                                  />
                                </Link>
                                <FeaturedBadge
                                  featuredUntil={listing.featuredUntil}
                                  isFeatured={listing.isFeatured}
                                />
                                <BoostedBadge boostedUntil={listing.boostedUntil} />
                              </div>
                              {listing.status === "draft" ? (
                                <p className="mt-1 text-xs font-normal text-amber-800">
                                  Not visible to buyers yet
                                </p>
                              ) : null}
                            </td>
                            <td className="w-px whitespace-nowrap px-3 py-2 text-[hsl(var(--dashboard-main-fg))]">
                              {listing.store?.id ? (
                                <Link
                                  href={`${WEB_APP_ROUTES.accountStorefront}?storeId=${listing.store.id}`}
                                  className="font-medium text-[hsl(var(--dashboard-accent))] underline-offset-2 hover:underline"
                                >
                                  {listing.store.name}
                                  {listing.store.isPrimary ? (
                                    <span className="ml-1 text-xs font-normal text-[hsl(var(--dashboard-sidebar-muted))]">
                                      primary
                                    </span>
                                  ) : null}
                                </Link>
                              ) : (
                                <span className="text-[hsl(var(--dashboard-sidebar-muted))]">
                                  —
                                </span>
                              )}
                            </td>
                            <td className="w-px whitespace-nowrap px-3 py-2">
                              <SellerListingPriceLine listing={listing} />
                            </td>
                            <td className="w-px px-3 py-2">
                              <div className="flex items-center gap-2 whitespace-nowrap">
                                <ListingStatusBadge status={listing.status} />
                                {(listing.status === "active" ||
                                  listing.status === "paused") &&
                                listing.expiresAt ? (
                                  <span className="text-xs text-[hsl(var(--dashboard-sidebar-muted))]">
                                    {formatExpiresIn(listing.expiresAt)}
                                  </span>
                                ) : null}
                                {listing.status === "expired" && listing.expiresAt ? (
                                  <span className="text-xs text-[hsl(var(--dashboard-sidebar-muted))]">
                                    {formatExpiredAgo(listing.expiresAt)}
                                  </span>
                                ) : null}
                                {listing.status === "suspended_seller" ? (
                                  <span className="text-xs text-destructive">
                                    Seller suspended
                                  </span>
                                ) : null}
                              </div>
                              {listing.status === "removed" && listing.removalReason ? (
                                <p className="mt-1 max-w-xs whitespace-normal text-xs text-destructive">
                                  {listing.removalReason}
                                </p>
                              ) : null}
                              {listing.status === "rejected" && listing.rejectionReason ? (
                                <p className="mt-1 max-w-xs whitespace-normal text-xs text-destructive">
                                  {listing.rejectionReason}
                                </p>
                              ) : null}
                              {(listing.status === "flagged" ||
                                listing.status === "under_investigation" ||
                                listing.status === "pending_review") &&
                              listing.moderationNotes ? (
                                <p className="mt-1 max-w-xs whitespace-normal text-xs text-amber-700">
                                  {listing.moderationNotes}
                                </p>
                              ) : null}
                            </td>
                            <td className="w-px whitespace-nowrap px-3 py-2 text-xs text-[hsl(var(--dashboard-sidebar-muted))]">
                              {formatListedAgo(
                                resolveListingListedAt(
                                  listing.createdAt,
                                  listing.activatedAt,
                                ),
                              )}
                              <span> · {formatUpdatedAgo(listing.updatedAt)}</span>
                            </td>
                            <td className="w-px whitespace-nowrap px-3 py-2 text-[hsl(var(--dashboard-main-fg))]">
                              {listing.viewCount}
                            </td>
                            <td className="w-px whitespace-nowrap px-3 py-2">
                              <ListingSellerActions
                                listing={listing}
                                actionId={actionId}
                                onAction={(id, action) => void runAction(id, action)}
                                listingActionsBlocked={sellerSuspended}
                                listingActionsBlockedReason={sellerBlockMessage}
                                duplicateBlocked={duplicateBlocked}
                                duplicateBlockedReason={listingGateMessage}
                                sellerVerified={isSellerVerified(
                                  sellerVerificationStatus?.sellerStatus,
                                )}
                                boostsEnabled={boostsEnabled}
                                featuredEnabled={featuredEnabled}
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              ))}
          </div>
        </DashboardTableBody>
      </Card>
      <ListingPackageDialog
        open={packageDialog != null}
        title="Renew listing"
        confirmLabel="Renew"
        defaultPackage={DEFAULT_RENEW_PACKAGE}
        options={renewPackageOptions}
        onClose={() => setPackageDialog(null)}
        onConfirm={(packageType) => void handlePackageConfirm(packageType)}
      />
      {boostDialogListingId && (
        <ListingBoostDialog
          open
          listingId={boostDialogListingId}
          source="listings_table"
          onClose={() => setBoostDialogListingId(null)}
          onSuccess={() => void load()}
        />
      )}
      {featuredDialogListingId && (
        <ListingFeaturedDialog
          open
          listingId={featuredDialogListingId}
          onClose={() => setFeaturedDialogListingId(null)}
          onSuccess={() => void load()}
        />
      )}
      <MarkSoldDialog
        open={soldListingId != null}
        confirming={Boolean(soldListingId && actionId === soldListingId)}
        onClose={() => {
          if (!actionId) setSoldListingId(null);
        }}
        onConfirm={(closeChannel) => void handleSoldConfirm(closeChannel)}
      />
      <ConfirmDialog
        open={availableListingId != null}
        title="Mark as available again?"
        message={
          availableListingId
            ? `Put “${listings.find((item) => item.id === availableListingId)?.title ?? "this listing"}” back on sale? ${COMMERCE_PUBLIC_COPY.markAvailableAgainHint}`
            : COMMERCE_PUBLIC_COPY.markAvailableAgainHint
        }
        confirmLabel="Mark as available"
        loading={Boolean(availableListingId && actionId === availableListingId)}
        onCancel={() => {
          if (!actionId) setAvailableListingId(null);
        }}
        onConfirm={() => void handleAvailableConfirm()}
      />
      <ConfirmDialog
        open={deleteListingId != null}
        title="Delete listing?"
        message={
          deleteListingId
            ? `Delete “${listings.find((item) => item.id === deleteListingId)?.title ?? "this listing"}”? This cannot be undone.`
            : "Delete this listing? This cannot be undone."
        }
        confirmLabel="Delete listing"
        tone="danger"
        loading={Boolean(deleteListingId && actionId === deleteListingId)}
        onCancel={() => {
          if (!actionId) setDeleteListingId(null);
        }}
        onConfirm={() => void handleDeleteConfirm()}
      />
      <SellerVerificationModal
        open={showGateModal}
        onClose={() => setShowGateModal(false)}
        title={listingGateTitle(sellerVerificationStatus)}
        message={listingGateMessage}
        dismissible
      />
    </DashboardPageShell>
  );
}

export function SellerSalesPage() {
  const [rows, setRows] = useState<Array<Array<React.ReactNode>>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingReviews, setPendingReviews] = useState<PendingReviewItem[]>([]);
  const [dismissedReviewIds, setDismissedReviewIds] = useState<Set<string>>(new Set());
  const [reviewModalOpen, setReviewModalOpen] = useState(false);

  const loadPendingReviews = useCallback(async () => {
    try {
      const pending = await trustService.getPendingSellerReviews();
      setPendingReviews(pending);
    } catch {
      setPendingReviews([]);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    void Promise.all([sellerService.getSoldListings(), loadPendingReviews()])
      .then(([result]) => {
        if (cancelled) return;
        setRows(
          result.data.map((listing) => [
            <TruncatedText key={listing.id} text={listing.title} />,
            formatCurrency(listing.price, listing.currency),
            new Date(listing.updatedAt).toLocaleDateString(),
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
  }, [loadPendingReviews]);

  const visiblePendingReview = pendingReviews.find(
    (item) => !dismissedReviewIds.has(item.listingId),
  );

  return (
    <DashboardPageShell
      title="Sales"
      description="Track completed sales."
      loading={loading}
      error={error}
      empty={!loading && !error && rows.length === 0}
      emptyTitle="No sales yet"
    >
      {visiblePendingReview ? (
        <div className="mb-6 flex flex-col gap-3 rounded-lg border border-[hsl(var(--dashboard-sidebar-border))] bg-card px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-[hsl(var(--dashboard-main-fg))]">
              Rate this buyer
              {visiblePendingReview.counterpartyName
                ? ` (${visiblePendingReview.counterpartyName})`
                : ''}
            </p>
            <p className="text-xs text-[hsl(var(--dashboard-sidebar-muted))]">
              Optional — only shown after a settled sale.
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
      {visiblePendingReview ? (
        <ReviewBuyerPromptDialog
          open={reviewModalOpen}
          listingId={visiblePendingReview.listingId}
          buyerId={visiblePendingReview.counterpartyId}
          buyerName={visiblePendingReview.counterpartyName}
          onSubmitted={() => {
            void loadPendingReviews();
          }}
          onClose={() => setReviewModalOpen(false)}
        />
      ) : null}
      <Card>
        <DataTable columns={["Title", "Price", "Sold"]} rows={rows} />
      </Card>
    </DashboardPageShell>
  );
}

export function SellerVerificationPage() {
  const [status, setStatus] = useState<SellerVerificationStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [phone, setPhone] = useState("");
  const [normalizedPhone, setNormalizedPhone] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [files, setFiles] = useState<{
    idDocument?: File;
    selfie?: File;
    addressProof?: File;
  }>({});

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const response = await sellerVerificationService.getStatus();
      setStatus(response);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load verification",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  function handleFileChange(field: keyof typeof files, file: File | undefined) {
    setFiles((current) => ({ ...current, [field]: file }));
  }

  async function handleSendOtp() {
    if (!phone.trim()) {
      setError("Enter your phone number.");
      return;
    }
    const e164 = normalizeIrishPhoneToE164(phone);
    if (!e164) {
      setError(IRISH_MOBILE_VALIDATION_MESSAGE);
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await sellerVerificationService.phone({
        action: "send_otp",
        phone: e164,
      });
      setNormalizedPhone(e164);
      setOtpSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send OTP");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVerifyOtp(event: React.FormEvent) {
    event.preventDefault();
    const e164 = normalizedPhone || normalizeIrishPhoneToE164(phone);
    if (!e164) {
      setError(IRISH_MOBILE_VALIDATION_MESSAGE);
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await sellerVerificationService.phone({
        action: "verify_otp",
        phone: e164,
        code: otpCode.trim(),
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid OTP");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmitDocuments(event: React.FormEvent) {
    event.preventDefault();
    if (!files.idDocument || !files.selfie) {
      setError("ID document and selfie are required.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await sellerVerificationService.start();

      const [idDocumentPath, selfiePath, addressDocumentPath] = await Promise.all([
        sellerVerificationService.uploadDocument(files.idDocument, "id"),
        sellerVerificationService.uploadDocument(files.selfie, "selfie"),
        files.addressProof
          ? sellerVerificationService.uploadDocument(files.addressProof, "address")
          : Promise.resolve(undefined),
      ]);

      const phoneE164 = normalizedPhone || normalizeIrishPhoneToE164(phone);
      await sellerVerificationService.submit({
        idDocumentPath,
        selfiePath,
        ...(addressDocumentPath ? { addressDocumentPath } : {}),
        ...(phoneE164 ? { phoneNumber: phoneE164 } : {}),
      });
      setFiles({});
      await load();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to submit verification",
      );
    } finally {
      setSubmitting(false);
    }
  }

  const stage = status?.currentStage;
  const canSubmitDocs =
    status &&
    status.sellerStatus !== "verified" &&
    !status.verificationRequestedAt &&
    status.phoneVerified &&
    status.emailVerified;

  return (
    <DashboardPageShell
      title="Verification"
      description="Complete verification to earn a trusted seller badge and remove the 5-listing limit."
      loading={loading}
      error={error}
      empty={false}
    >
      {status && status.sellerStatus !== "verified" && (
        <VerificationProgressBar
          className="mb-4"
          used={status.approvedListingCount ?? status.unverifiedListingCount}
          limit={status.sellerLimit}
        />
      )}

      <Card title="Verification status">
        {status ? (
          <dl className="mb-6 space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-[hsl(var(--dashboard-sidebar-muted))]">Seller status</dt>
              <dd className="font-medium capitalize">
                {status.sellerStatus.replace(/_/g, " ")}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[hsl(var(--dashboard-sidebar-muted))]">Phone</dt>
              <dd>{status.phoneVerified ? "Verified" : "Required"}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[hsl(var(--dashboard-sidebar-muted))]">Email</dt>
              <dd>{status.emailVerified ? "Verified" : "Required"}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[hsl(var(--dashboard-sidebar-muted))]">Identity</dt>
              <dd>{status.idVerified ? "Verified" : stage === "review" ? "Under review" : "Pending"}</dd>
            </div>
            {status.verificationRejectedReason && (
              <div className="flex justify-between gap-4">
                <dt className="text-[hsl(var(--dashboard-sidebar-muted))]">Rejection reason</dt>
                <dd className="text-right text-destructive">
                  {status.verificationRejectedReason}
                </dd>
              </div>
            )}
          </dl>
        ) : null}

        {status?.sellerStatus === "verified" && (
          <p className="text-sm font-medium text-green-700">
            {SELLER_VERIFICATION_MESSAGES.APPROVED}
          </p>
        )}

        {status?.sellerStatus === "under_review" && (
          <p className="text-sm text-[hsl(var(--dashboard-sidebar-muted))]">
            {SELLER_VERIFICATION_MESSAGES.UNDER_REVIEW}
          </p>
        )}

        {stage === "phone" && (
          <div className="space-y-4">
            <p className="text-sm text-[hsl(var(--dashboard-sidebar-muted))]">
              Verify your phone number with a one-time code.
            </p>
            <div className="flex items-center gap-1.5">
              <label htmlFor="seller-resource-phone" className="text-sm font-medium">
                Mobile number
              </label>
              <IrishMobilePrefixTooltip />
            </div>
            <input
              id="seller-resource-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="087 123 4567"
              className="w-full rounded-lg border border-[hsl(var(--dashboard-sidebar-border))] px-3 py-2 text-sm"
            />
            {!otpSent ? (
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleSendOtp()}
                className="rounded-lg bg-[hsl(var(--dashboard-accent))] px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
              >
                Send OTP
              </button>
            ) : (
              <form onSubmit={(e) => void handleVerifyOtp(e)} className="space-y-3">
                <input
                  type="text"
                  inputMode="numeric"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="Enter OTP code"
                  className="w-full rounded-lg border border-[hsl(var(--dashboard-sidebar-border))] px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-[hsl(var(--dashboard-accent))] px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
                >
                  Verify phone
                </button>
              </form>
            )}
          </div>
        )}

        {stage === "email" && (
          <p className="text-sm text-[hsl(var(--dashboard-sidebar-muted))]">
            Confirm your email address using the link sent at registration, then refresh this page.
          </p>
        )}

        {canSubmitDocs && (
          <form onSubmit={(e) => void handleSubmitDocuments(e)} className="space-y-4">
            <p className="text-sm text-[hsl(var(--dashboard-sidebar-muted))]">
              Upload your identity documents for manual review.
            </p>
            {(
              [
                ["idDocument", "Government ID (required)"],
                ["selfie", "Selfie photo (required)"],
                ["addressProof", "Proof of address (optional)"],
              ] as const
            ).map(([field, label]) => (
              <div key={field}>
                <label className="mb-1 block text-sm font-medium text-[hsl(var(--dashboard-main-fg))]">
                  {label}
                </label>
                <input
                  type="file"
                  accept="image/jpeg,image/jpg,image/png,image/webp,application/pdf,.jpg,.jpeg,.png,.webp,.pdf"
                  onChange={(event) =>
                    handleFileChange(field, event.target.files?.[0])
                  }
                  className="block w-full text-sm text-[hsl(var(--dashboard-main-fg))]"
                />
              </div>
            ))}
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[hsl(var(--dashboard-accent))] px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
            >
              {submitting ? "Uploading…" : "Submit for review"}
            </button>
          </form>
        )}
      </Card>
    </DashboardPageShell>
  );
}

export function SellerCreateListingPage() {
  const router = useRouter();
  const feedback = useAppFeedback();
  const [categories, setCategories] = useState<SellerCategoryOption[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);
  const [error, setError] = useState<SellerFormError | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [shareSuccess, setShareSuccess] =
    useState<ListingShareSuccessContext | null>(null);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [nudgeMessage, setNudgeMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<string | null>(null);
  const [verificationBlocked, setVerificationBlocked] = useState(false);
  const [gateStatus, setGateStatus] = useState<SellerVerificationStatus | null>(null);
  const [gateModalOpen, setGateModalOpen] = useState(false);
  const [blockMessage, setBlockMessage] = useState<string | undefined>();
  const progressLockRef = useRef(false);

  useEffect(() => {
    void sellerVerificationService
      .getStatus()
      .then((status) => {
        const blocked = isListingCreationBlocked(status);
        setVerificationBlocked(blocked);
        setGateStatus(status);
        setBlockMessage(listingGateBlockMessage(status));

        if (blocked && status.sellerStatus === "verification_required") {
          router.replace(WEB_APP_ROUTES.accountVerification);
        } else if (blocked) {
          router.replace(WEB_APP_ROUTES.accountSelling);
        }
      })
      .catch(() => undefined);
  }, [router]);

  useEffect(() => {
    let cancelled = false;
    setCategoriesLoading(true);
    setCategoriesError(null);
    void listingsService
      .getCategories()
      .then((cats) => {
        if (cancelled) return;
        if (cats.length === 0) {
          setCategoriesError(USER_FACING_ERRORS.categoriesUnavailable);
          setCategories([]);
          return;
        }
        setCategories(cats.map((c) => ({ id: c.id, name: c.name, slug: c.slug })));
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setCategoriesError(
            userFacingErrorMessage(err, USER_FACING_ERRORS.categoriesUnavailable),
          );
        }
      })
      .finally(() => {
        if (!cancelled) setCategoriesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleGenericProgress(
    data: ListingFormData,
    completedStep: number,
  ): Promise<ListingProgressSaveResult> {
    if (completedStep !== 2) return {};
    if (progressLockRef.current) return { leftPage: true };
    progressLockRef.current = true;
    setSubmitting(true);
    setSubmitStatus("Saving draft…");
    setError(null);
    try {
      const catalog = await deliveryService.getCatalog();
      const deliverySelections = selectionsFromDeliveryState(
        catalog,
        data.delivery,
      );
      const payload = buildListingCreatePayload(
        data,
        categories,
        deliverySelections,
      );
      const response = await sellerService.createListing(payload);
      const listingId = response.data?.id;
      if (!listingId) {
        throw new Error(USER_FACING_ERRORS.listingCreateIncomplete);
      }
      clearGenericListingDraft();
      router.replace(`/account/listings/${listingId}/edit?step=photos`);
      return { leftPage: true };
    } catch (err) {
      progressLockRef.current = false;
      if (err instanceof ApiClientError && err.status === 403) {
        setVerificationBlocked(true);
        setGateModalOpen(true);
        setBlockMessage(err.message);
      }
      throw err instanceof Error
        ? err
        : new Error("We could not save your draft. Please try again.");
    } finally {
      setSubmitting(false);
      setSubmitStatus(null);
    }
  }

  async function handleVehicleProgress(
    data: VehicleFormData,
    completedStep: number,
  ): Promise<ListingProgressSaveResult> {
    if (completedStep !== 4) return {};
    if (progressLockRef.current) return { leftPage: true };
    progressLockRef.current = true;
    setSubmitting(true);
    setSubmitStatus("Saving draft…");
    setError(null);
    try {
      const categoryId =
        data.categoryId || categories.find((c) => isVehicleCategory(c))?.id;
      if (!categoryId) {
        throw new Error("Select the Vehicles category.");
      }
      const catalog = await deliveryService.getCatalog();
      const deliverySelections = buildVehicleDeliverySelections(
        catalog,
        data.deliveryMode,
        data.feeDublin,
        data.feeIreland,
        data.customDeliveryLabel,
      );
      const payload = buildVehicleListingCreatePayload(
        data,
        categoryId,
        deliverySelections,
      );
      const response = await sellerService.createListing(payload);
      const listingId = response.data?.id;
      if (!listingId) {
        throw new Error(USER_FACING_ERRORS.listingCreateIncomplete);
      }
      clearVehicleListingDraft();
      router.replace(`/account/listings/${listingId}/edit?step=photos`);
      return { leftPage: true };
    } catch (err) {
      progressLockRef.current = false;
      if (err instanceof ApiClientError && err.status === 403) {
        setVerificationBlocked(true);
        setGateModalOpen(true);
        setBlockMessage(err.message);
      }
      throw err instanceof Error
        ? err
        : new Error("We could not save your draft. Please try again.");
    } finally {
      setSubmitting(false);
      setSubmitStatus(null);
    }
  }

  async function handleGenericSubmit(
    data: ListingFormData,
    intent: ListingWizardSubmitIntent = "save_draft",
  ) {
    const submitForReview = intent === "submit_for_review";
    setSubmitting(true);
    setSubmitStatus(submitForReview ? "Saving listing…" : "Saving draft…");
    setError(null);
    setSuccess(null);
    setShareSuccess(null);
    let createdListingId: string | undefined;
    try {
      const catalog = await deliveryService.getCatalog();
      const deliverySelections = selectionsFromDeliveryState(
        catalog,
        data.delivery,
      );
      const payload = buildListingCreatePayload(
        data,
        categories,
        deliverySelections,
      );
      const response = await sellerService.createListing(payload);
      const listingId = response.data?.id;
      const nudge = (response.data as { sellerNudgeMessage?: string } | undefined)
        ?.sellerNudgeMessage;
      if (nudge) setNudgeMessage(nudge);
      if (!listingId) {
        throw new Error(USER_FACING_ERRORS.listingCreateIncomplete);
      }
      createdListingId = listingId;

      let photoUploadFailed = false;
      if (data.images.length > 0) {
        setSubmitStatus(`Uploading photos (0/${data.images.length})…`);
        try {
          await sellerService.uploadListingImages(listingId, data.images, {
            onProgress: (done, total) => {
              setSubmitStatus(`Uploading photos (${done}/${total})…`);
            },
          });
        } catch {
          photoUploadFailed = true;
        }
      }

      let listingStatus: string = "draft";
      if (submitForReview) {
        if (photoUploadFailed || data.images.length === 0) {
          throw new Error(
            "Add at least one photo before submitting for review. Your draft was saved — open Edit to add photos, then submit.",
          );
        }
        setSubmitStatus("Submitting for review…");
        const submitted = await sellerService.submitForReview(listingId);
        listingStatus = submitted.data?.status ?? "pending_review";
      }

      setSubmitStatus("Finishing…");

      const message = photoUploadFailed
        ? USER_FACING_ERRORS.draftSavedPhotoFailed
        : listingStatus === "flagged"
          ? "Held for review. An admin will check this car before it can be listed."
        : listingStatus === "pending_review"
          ? nudge
            ? `Submitted for review. ${nudge}`
            : "Submitted for review. An admin will check it before it goes live."
          : nudge
            ? `Draft saved. ${nudge}`
            : "Draft saved. It is not in the review queue yet — submit when you are ready.";
      setSuccess(message);
      if (photoUploadFailed) {
        setError({ message: USER_FACING_ERRORS.draftSavedPhotoFailed });
      }
      clearGenericListingDraft();
      setShareSuccess({
        listingId,
        listingStatus,
        title: data.title.trim(),
        description: data.description.trim(),
        categoryId: data.categoryId || categories[0]?.id,
        categoryName: categories.find(
          (c) => c.id === (data.categoryId || categories[0]?.id),
        )?.name,
        condition: data.condition,
        location: data.location.trim() || "Ireland",
        price: data.salePrice,
        images: [],
        message,
      });
      void aiMarketingService
        .listListingImages(listingId)
        .then((images) => {
          setShareSuccess((prev) =>
            prev && prev.listingId === listingId ? { ...prev, images } : prev,
          );
        })
        .catch(() => undefined);
    } catch (err) {
      if (createdListingId) {
        clearGenericListingDraft();
        const savedButFailed =
          err instanceof Error
            ? err.message
            : USER_FACING_ERRORS.draftSavedPhotoFailed;
        setError({ message: savedButFailed });
        setSuccess(savedButFailed);
        setShareSuccess({
          listingId: createdListingId,
          listingStatus: "draft",
          title: data.title.trim(),
          description: data.description.trim(),
          categoryId: data.categoryId || categories[0]?.id,
          categoryName: categories.find(
            (c) => c.id === (data.categoryId || categories[0]?.id),
          )?.name,
          condition: data.condition,
          location: data.location.trim() || "Ireland",
          price: data.salePrice,
          images: [],
          message: savedButFailed,
        });
        return;
      }
      if (err instanceof ApiClientError && err.status === 403) {
        setVerificationBlocked(true);
        setGateModalOpen(true);
        setBlockMessage(err.message);
      }
      setError(
        sellerFormErrorFromUnknown(err, "We could not save your listing. Please try again."),
      );
    } finally {
      setSubmitting(false);
      setSubmitStatus(null);
    }
  }

  async function handleVehicleSubmit(
    data: VehicleFormData,
    intent: ListingWizardSubmitIntent = "save_draft",
  ) {
    const submitForReview = intent === "submit_for_review";
    setSubmitting(true);
    setSubmitStatus(submitForReview ? "Saving listing…" : "Saving draft…");
    setError(null);
    setSuccess(null);
    setShareSuccess(null);
    let createdListingId: string | undefined;
    const title =
      [data.year, data.make, data.model].filter(Boolean).join(" ").trim() ||
      "Vehicle listing";
    try {
      const categoryId =
        data.categoryId || categories.find((c) => isVehicleCategory(c))?.id;
      if (!categoryId) {
        throw new Error("Select the Vehicles category.");
      }
      const catalog = await deliveryService.getCatalog();
      const deliverySelections = buildVehicleDeliverySelections(
        catalog,
        data.deliveryMode,
        data.feeDublin,
        data.feeIreland,
        data.customDeliveryLabel,
      );
      const payload = buildVehicleListingCreatePayload(
        data,
        categoryId,
        deliverySelections,
      );
      const response = await sellerService.createListing(payload);
      const listingId = response.data?.id;
      const nudge = (response.data as { sellerNudgeMessage?: string } | undefined)
        ?.sellerNudgeMessage;
      if (nudge) setNudgeMessage(nudge);
      if (!listingId) {
        throw new Error(USER_FACING_ERRORS.listingCreateIncomplete);
      }
      createdListingId = listingId;

      let photoUploadFailed = false;
      if (data.images.length > 0) {
        setSubmitStatus(`Uploading photos (0/${data.images.length})…`);
        try {
          await sellerService.uploadListingImages(listingId, data.images, {
            onProgress: (done, total) => {
              setSubmitStatus(`Uploading photos (${done}/${total})…`);
            },
          });
        } catch {
          photoUploadFailed = true;
        }
      }

      let listingStatus: string = "draft";
      if (submitForReview) {
        if (photoUploadFailed || data.images.length === 0) {
          throw new Error(
            "Add at least one photo before submitting for review. Your draft was saved — open Edit to add photos, then submit.",
          );
        }
        setSubmitStatus("Submitting for review…");
        const submitted = await sellerService.submitForReview(listingId);
        listingStatus = submitted.data?.status ?? "pending_review";
      }

      setSubmitStatus("Finishing…");

      const message = photoUploadFailed
        ? USER_FACING_ERRORS.draftSavedPhotoFailed
        : listingStatus === "flagged"
          ? "Held for review. An admin will check this car before it can be listed."
        : listingStatus === "pending_review"
          ? nudge
            ? `Submitted for review. ${nudge}`
            : "Submitted for review. An admin will check it before it goes live."
          : nudge
            ? `Draft saved. ${nudge}`
            : "Draft saved. It is not in the review queue yet — submit when you are ready.";
      setSuccess(message);
      if (photoUploadFailed) {
        setError({ message: USER_FACING_ERRORS.draftSavedPhotoFailed });
      }
      clearVehicleListingDraft();
      setShareSuccess({
        listingId,
        listingStatus,
        title,
        description: data.sellerNotes.trim(),
        categoryId,
        categoryName: "Vehicles",
        condition: data.condition || data.customCondition || undefined,
        location: data.location.trim() || "Ireland",
        price: data.salePrice,
        images: [],
        isVehicle: true,
        message,
      });
      void aiMarketingService
        .listListingImages(listingId)
        .then((images) => {
          setShareSuccess((prev) =>
            prev && prev.listingId === listingId ? { ...prev, images } : prev,
          );
        })
        .catch(() => undefined);
    } catch (err) {
      if (createdListingId) {
        clearVehicleListingDraft();
        const savedButFailed =
          err instanceof Error
            ? err.message
            : USER_FACING_ERRORS.draftSavedPhotoFailed;
        setError({ message: savedButFailed });
        setSuccess(savedButFailed);
        setShareSuccess({
          listingId: createdListingId,
          listingStatus: "draft",
          title,
          description: data.sellerNotes.trim(),
          categoryId:
            data.categoryId || categories.find((c) => isVehicleCategory(c))?.id,
          categoryName: "Vehicles",
          condition: data.condition || data.customCondition || undefined,
          location: data.location.trim() || "Ireland",
          price: data.salePrice,
          images: [],
          isVehicle: true,
          message: savedButFailed,
        });
        return;
      }
      if (err instanceof ApiClientError && err.status === 403) {
        setVerificationBlocked(true);
        setGateModalOpen(true);
        setBlockMessage(err.message);
      }
      setError(
        sellerFormErrorFromUnknown(err, "We could not save your listing. Please try again."),
      );
    } finally {
      setSubmitting(false);
      setSubmitStatus(null);
    }
  }

  async function handleShareSubmitForReview() {
    if (!shareSuccess) return;
    setSubmittingReview(true);
    setError(null);
    try {
      const submitted = await sellerService.submitForReview(shareSuccess.listingId);
      const held = submitted.data?.status === "flagged";
      feedback.success(
        held ? "Held for review" : "Submitted for review",
        held
          ? submitted.data?.moderationNotes?.trim() ||
              "An admin will check this car before it can be listed."
          : "An admin will check your listing before it goes live.",
      );
      setShareSuccess({
        ...shareSuccess,
        listingStatus: submitted.data?.status ?? "pending_review",
        message: held
          ? "Held for review. An admin will check this car before it can be listed."
          : "Submitted for review. Keep preparing share assets while you wait.",
      });
      setSuccess(
        held
          ? "Held for review. An admin will check this car before it can be listed."
          : "Submitted for review. Keep preparing share assets while you wait.",
      );
    } catch (err) {
      setError(
        sellerFormErrorFromUnknown(err, "We could not submit your listing for review. Please try again."),
      );
    } finally {
      setSubmittingReview(false);
    }
  }

  return (
    <DashboardPageShell
      title={shareSuccess ? "Share this listing" : "Create Listing"}
      description={
        shareSuccess
          ? "Prepare captions and creatives for your new draft."
          : "Add a new item to your store. Listings must follow our prohibited items policy."
      }
    >
      <SellerVerificationBanner className="mb-4" />
      {verificationBlocked ? (
        <Card className="space-y-3 p-5">
          <p className="text-sm text-foreground">
            {blockMessage ??
              "You cannot create listings right now. Finish seller setup or verification first."}
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href={WEB_APP_ROUTES.accountSelling}
              className="text-sm font-medium text-[hsl(var(--dashboard-accent))] underline"
            >
              Continue seller setup
            </Link>
            <Link
              href={WEB_APP_ROUTES.accountVerification}
              className="text-sm font-medium text-[hsl(var(--dashboard-accent))] underline"
            >
              Verification
            </Link>
          </div>
        </Card>
      ) : shareSuccess ? (
        <>
          {error ? <SellerFormErrorBanner error={error} /> : null}
          <ListingShareSuccessPanel
            context={shareSuccess}
            submittingReview={submittingReview}
            onSubmitForReview={() => void handleShareSubmitForReview()}
            onDone={() => router.push(WEB_APP_ROUTES.accountListings)}
            onImagesChange={(images) =>
              setShareSuccess((prev) => (prev ? { ...prev, images } : prev))
            }
          />
        </>
      ) : (
        <>
      <SellerVerificationModal
        open={gateModalOpen}
        onClose={() => setGateModalOpen(false)}
        title={listingGateTitle(gateStatus)}
        message={blockMessage}
        dismissible
      />
      {nudgeMessage && (
        <VerificationBanner type="info" message={nudgeMessage} className="mb-4" />
      )}
      <p className="mb-4 text-sm text-[hsl(var(--dashboard-sidebar-muted))]">
        Before you list, review our{" "}
        <Link
          href="/policies/prohibited-items"
          className="font-medium text-[hsl(var(--dashboard-accent))] underline"
        >
          Prohibited Items Policy
        </Link>
        . Alcohol, pork, adult items, gambling, intoxicants, weapons, and illegal goods are not
        allowed.
      </p>
      {categoriesLoading && (
        <p className="mb-4 text-sm text-[hsl(var(--dashboard-sidebar-muted))]">
          Loading categories…
        </p>
      )}
      {categoriesError && (
        <p className="mb-4 text-sm text-destructive">{categoriesError}</p>
      )}
      <SellerFormErrorBanner error={error} />
      {success && <p className="mb-4 text-sm text-green-700">{success}</p>}
      <ListingSubmitOverlay open={submitting} status={submitStatus} />
      <Card>
        <ListingFormRouter
          categories={categories}
          disabled={
            categoriesLoading ||
            !!categoriesError ||
            categories.length === 0 ||
            submitting
          }
          submitLabel="Save draft"
          onGenericSubmit={(data, intent) => void handleGenericSubmit(data, intent)}
          onVehicleSubmit={(data, intent) => void handleVehicleSubmit(data, intent)}
          onGenericSaveProgress={handleGenericProgress}
          onVehicleSaveProgress={handleVehicleProgress}
        />
      </Card>
        </>
      )}
    </DashboardPageShell>
  );
}

export function SellerEditListingPage({
  listingId,
  duplicatedHint = false,
  stepSlug,
}: {
  listingId: string;
  duplicatedHint?: boolean;
  stepSlug?: string;
}) {
  const router = useRouter();
  const feedback = useAppFeedback();
  const { user } = useAuth();
  const [categories, setCategories] = useState<SellerCategoryOption[]>([]);
  const [initialData, setInitialData] =
    useState<Partial<ListingFormData> | null>(null);
  const [vehicleInitialData, setVehicleInitialData] =
    useState<Partial<VehicleFormData> | null>(null);
  const [initialCategoryId, setInitialCategoryId] = useState<string | undefined>();
  const [initialStoreId, setInitialStoreId] = useState<string | undefined>();
  const [listingStatus, setListingStatus] = useState<string | null>(null);
  const [moderationNotes, setModerationNotes] = useState<string | undefined>();
  const [review, setReview] = useState<ListingReviewContext | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<SellerFormError | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<string | null>(null);
  const editProgressLockRef = useRef(false);
  const [deliverySelections, setDeliverySelections] = useState<
    ListingDeliverySelection[]
  >([]);
  const [deliveryReviewStatus, setDeliveryReviewStatus] = useState<
    "none" | "pending-review" | "rejected"
  >("none");
  const [priceReviewStatus, setPriceReviewStatus] = useState<
    "none" | "pending-review" | "rejected"
  >("none");
  const [titleReviewStatus, setTitleReviewStatus] = useState<
    "none" | "pending-review" | "rejected"
  >("none");
  const [titleAmendRequired, setTitleAmendRequired] = useState(false);
  const [liveTitle, setLiveTitle] = useState<string | undefined>();
  const [deliveryReviewNotes, setDeliveryReviewNotes] = useState<
    string | undefined
  >();
  const [priceReviewNotes, setPriceReviewNotes] = useState<
    string | undefined
  >();
  const [titleReviewNotes, setTitleReviewNotes] = useState<
    string | undefined
  >();
  const [existingImages, setExistingImages] = useState<Listing["images"]>([]);
  const [removingImageId, setRemovingImageId] = useState<string | null>(null);
  const [reorderingImages, setReorderingImages] = useState(false);
  const [showDuplicatedBanner, setShowDuplicatedBanner] = useState(duplicatedHint);
  const [boostDialogOpen, setBoostDialogOpen] = useState(false);
  const [boostsEnabled, setBoostsEnabled] = useState(true);

  useEffect(() => {
    if (!duplicatedHint) return;
    setShowDuplicatedBanner(true);
    router.replace(`/account/listings/${listingId}/edit`, { scroll: false });
  }, [duplicatedHint, listingId, router]);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const [cats, listing] = await Promise.all([
          listingsService.getCategories(),
          listingsService.getById(listingId),
        ]);
        setCategories(cats.map((c) => ({ id: c.id, name: c.name, slug: c.slug })));
        if (!listing) {
          setError({ message: "Listing not found." });
          return;
        }
        setListingStatus(listing.status);
        void monetizationService
          .getBoostCatalog(listingId)
          .then((catalog) => setBoostsEnabled(catalog.boostsEnabled))
          .catch(() => undefined);
        setModerationNotes(listing.moderationNotes);
        setExistingImages(listing.images ?? []);
        setDeliverySelections(listing.deliveryOptions ?? []);

        setInitialCategoryId(listing.categoryId);
        setInitialStoreId(listing.storeId ?? listing.store?.id);
        let editorTitle = listing.title;
        let pricingFields = formPricingFromFields({
          price: listing.price,
          salePrice: listing.salePrice,
          originalPrice: listing.originalPrice,
        });

        try {
          const [deliveryState, pricingState, titleState] = await Promise.all([
            deliveryService.getSellerState(listingId),
            pricingService.getSellerState(listingId),
            titleAmendService.getSellerState(listingId),
          ]);
          const formDelivery = deliveryState.pendingDeliveryOptions?.length
            ? deliveryState.pendingDeliveryOptions
            : deliveryState.deliveryOptions;
          setDeliverySelections(formDelivery);
          setDeliveryReviewStatus(deliveryState.deliveryReviewStatus ?? "none");
          setDeliveryReviewNotes(deliveryState.reviewNotes);
          pricingFields = formPricingFromFields(
            pricingState.pendingPricing ?? pricingState.pricing,
          );
          setPriceReviewStatus(pricingState.priceReviewStatus ?? "none");
          setPriceReviewNotes(pricingState.reviewNotes);
          setTitleAmendRequired(titleState.titleAmendRequired);
          setLiveTitle(titleState.liveTitle);
          setTitleReviewStatus(titleState.titleReviewStatus ?? "none");
          setTitleReviewNotes(titleState.reviewNotes);
          editorTitle = titleState.pendingTitle ?? titleState.liveTitle;
        } catch {
          setDeliveryReviewStatus("none");
          setPriceReviewStatus("none");
          setTitleReviewStatus("none");
          setTitleAmendRequired(Boolean(listing.activatedAt));
          setLiveTitle(listing.title);
          editorTitle = listing.title;
        }

        const isVehicleListing =
          listing.category && isVehicleCategory(listing.category);

        if (isVehicleListing) {
          setVehicleInitialData(
            vehicleFormDataFromListing(listing, pricingFields),
          );
          setInitialData(null);
        } else {
          setInitialData({
            title: editorTitle,
            description: listing.description,
            salePrice: pricingFields.salePrice,
            originalPrice: pricingFields.originalPrice,
            condition: listing.condition,
            categoryId: listing.categoryId,
            storeId: listing.storeId ?? listing.store?.id,
            location: listing.location.label,
            reserveWindowHours:
              listing.reserveWindowHours === 4 ||
              listing.reserveWindowHours === 12 ||
              listing.reserveWindowHours === 24
                ? listing.reserveWindowHours
                : 12,
            images: [],
          });
          setVehicleInitialData(null);
        }
        if (
          listing.status === "draft" ||
          listing.status === "pending_review" ||
          listing.status === "rejected"
        ) {
          try {
            const reviewData = await sellerService.getListingReview(listingId);
            setReview(reviewData);
          } catch {
            setReview(null);
          }
        }
      } catch (err) {
        setError(
          sellerFormErrorFromUnknown(err, "We could not load this listing. Please try again."),
        );
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, [listingId]);

  async function handleReviewReply(content: string) {
    const data = await sellerService.sendListingReviewMessage(
      listingId,
      content,
    );
    setReview(data);
    setModerationNotes(data.listing.moderationNotes);
  }

  async function handleReorderExistingImages(images: Listing["images"]) {
    setReorderingImages(true);
    setError(null);
    try {
      const reordered = await sellerService.reorderListingImages(
        listingId,
        images,
      );
      setExistingImages(reordered);
    } catch (err) {
      setError(
        sellerFormErrorFromUnknown(err, "We could not reorder your photos. Please try again."),
      );
    } finally {
      setReorderingImages(false);
    }
  }

  async function handleRemoveExistingImage(imageId: string) {
    setRemovingImageId(imageId);
    setError(null);
    try {
      await sellerService.removeListingImage(listingId, imageId);
      setExistingImages((prev) => prev.filter((image) => image.id !== imageId));
    } catch (err) {
      setError(
        sellerFormErrorFromUnknown(err, "We could not remove that photo. Please try again."),
      );
    } finally {
      setRemovingImageId(null);
    }
  }

  async function handleGenericProgress(
    data: ListingFormData,
    completedStep: number,
  ): Promise<ListingProgressSaveResult> {
    if (completedStep !== 2 && completedStep !== 3) return {};
    if (!listingAllowsProgressWrite(listingStatus)) return {};
    if (editProgressLockRef.current) return {};
    editProgressLockRef.current = true;
    setSubmitting(true);
    setSubmitStatus("Saving draft…");
    setError(null);
    try {
      const catalog = await deliveryService.getCatalog();
      const selections = selectionsFromDeliveryState(catalog, data.delivery);
      const payload = buildListingUpdatePayload(
        data,
        categories,
        selections,
        true,
        true,
        !titleAmendRequired,
      );
      await sellerService.updateListing(listingId, payload);
      clearGenericListingEditDraft(listingId);
      let uploadedImages: Listing["images"] | undefined;
      if (completedStep === 3 && data.images.length > 0) {
        setSubmitStatus(`Uploading photos (0/${data.images.length})…`);
        uploadedImages = await sellerService.uploadListingImages(
          listingId,
          data.images,
          {
            onProgress: (done, total) => {
              setSubmitStatus(`Uploading photos (${done}/${total})…`);
            },
          },
        );
        if (uploadedImages.length > 0) {
          setExistingImages((prev) => [...prev, ...uploadedImages!]);
        }
      }
      rememberListingWizardStep(
        listingId,
        completedStep === 2 ? "photos" : "review",
      );
      return { uploadedImages };
    } finally {
      editProgressLockRef.current = false;
      setSubmitting(false);
      setSubmitStatus(null);
    }
  }

  async function handleVehicleProgress(
    data: VehicleFormData,
    completedStep: number,
  ): Promise<ListingProgressSaveResult> {
    if (completedStep !== 4 && completedStep !== 5) return {};
    if (!listingAllowsProgressWrite(listingStatus)) return {};
    if (editProgressLockRef.current) return {};
    editProgressLockRef.current = true;
    setSubmitting(true);
    setSubmitStatus("Saving draft…");
    setError(null);
    try {
      const categoryId = data.categoryId || initialCategoryId;
      if (!categoryId) throw new Error("Missing category.");
      const catalog = await deliveryService.getCatalog();
      const selections = buildVehicleDeliverySelections(
        catalog,
        data.deliveryMode,
        data.feeDublin,
        data.feeIreland,
        data.customDeliveryLabel,
      );
      const payload = buildVehicleListingUpdatePayload(
        data,
        categoryId,
        selections,
        true,
        true,
        !titleAmendRequired,
      );
      await sellerService.updateListing(listingId, payload);
      clearVehicleListingEditDraft(listingId);
      let uploadedImages: Listing["images"] | undefined;
      if (completedStep === 5 && data.images.length > 0) {
        setSubmitStatus(`Uploading photos (0/${data.images.length})…`);
        uploadedImages = await sellerService.uploadListingImages(
          listingId,
          data.images,
          {
            onProgress: (done, total) => {
              setSubmitStatus(`Uploading photos (${done}/${total})…`);
            },
          },
        );
        if (uploadedImages.length > 0) {
          setExistingImages((prev) => [...prev, ...uploadedImages!]);
        }
      }
      rememberListingWizardStep(
        listingId,
        completedStep === 4 ? "photos" : "review",
      );
      return { uploadedImages };
    } finally {
      editProgressLockRef.current = false;
      setSubmitting(false);
      setSubmitStatus(null);
    }
  }

  async function handleGenericSubmit(
    data: ListingFormData,
    intent: ListingWizardSubmitIntent = "save_draft",
  ) {
    const submitForReview = intent === "submit_for_review";
    setSubmitting(true);
    setSubmitStatus(submitForReview ? "Saving listing…" : "Saving draft…");
    setError(null);
    let detailsSaved = false;
    try {
      const catalog = await deliveryService.getCatalog();
      const selections = selectionsFromDeliveryState(catalog, data.delivery);
      const includeDelivery =
        listingStatus !== "active" && listingStatus !== "paused";
      const includePricing =
        listingStatus !== "active" && listingStatus !== "paused";
      const includeTitle = !titleAmendRequired;
      const payload = buildListingUpdatePayload(
        data,
        categories,
        selections,
        includeDelivery,
        includePricing,
        includeTitle,
      );
      await sellerService.updateListing(listingId, payload);
      detailsSaved = true;
      clearGenericListingEditDraft(listingId);
      if (
        titleAmendRequired &&
        liveTitle &&
        data.title.trim() &&
        data.title.trim() !== liveTitle.trim()
      ) {
        const titleResult = await titleAmendService.updateTitle(
          listingId,
          data.title,
        );
        if (titleResult.status === "pending-review") {
          setTitleReviewStatus("pending-review");
          setLiveTitle(titleResult.liveTitle);
        }
      }
      if (data.images.length > 0) {
        setSubmitStatus(`Uploading photos (0/${data.images.length})…`);
        try {
          await sellerService.uploadListingImages(listingId, data.images, {
            onProgress: (done, total) => {
              setSubmitStatus(`Uploading photos (${done}/${total})…`);
            },
          });
        } catch {
          setError({
            message:
              "Your listing details were saved, but we could not upload the new photo. Try adding the photo again.",
          });
          return;
        }
      }
      if (submitForReview) {
        setSubmitStatus("Submitting for review…");
        const submitted = await sellerService.submitForReview(listingId);
        if (submitted.data?.status === "flagged") {
          feedback.success(
            "Held for review",
            submitted.data.moderationNotes?.trim() ||
              "An admin will check this car before it can be listed.",
          );
        } else {
          feedback.success(
            "Submitted for review",
            "An admin will check your listing before it goes live.",
          );
        }
      } else {
        feedback.success(
          listingStatus === "draft" || listingStatus === "rejected"
            ? "Draft saved"
            : "Listing updated",
        );
      }
      setSubmitStatus("Finishing…");
      router.push("/account/listings");
    } catch (err) {
      if (detailsSaved) {
        setError({
          message:
            err instanceof Error
              ? err.message
              : "Your listing details were saved, but we could not finish the next step. Try again from My listings.",
        });
        return;
      }
      setError(
        sellerFormErrorFromUnknown(err, "We could not update your listing. Please try again."),
      );
    } finally {
      setSubmitting(false);
      setSubmitStatus(null);
    }
  }

  async function handleVehicleSubmit(
    data: VehicleFormData,
    intent: ListingWizardSubmitIntent = "save_draft",
  ) {
    const submitForReview = intent === "submit_for_review";
    setSubmitting(true);
    setSubmitStatus(submitForReview ? "Saving listing…" : "Saving draft…");
    setError(null);
    let detailsSaved = false;
    try {
      const categoryId = data.categoryId || initialCategoryId;
      if (!categoryId) throw new Error("Missing category.");
      const catalog = await deliveryService.getCatalog();
      const selections = buildVehicleDeliverySelections(
        catalog,
        data.deliveryMode,
        data.feeDublin,
        data.feeIreland,
        data.customDeliveryLabel,
      );
      const includeDelivery =
        listingStatus !== "active" && listingStatus !== "paused";
      const includePricing =
        listingStatus !== "active" && listingStatus !== "paused";
      const includeTitle = !titleAmendRequired;
      const payload = buildVehicleListingUpdatePayload(
        data,
        categoryId,
        selections,
        includeDelivery,
        includePricing,
        includeTitle,
      );
      await sellerService.updateListing(listingId, payload);
      detailsSaved = true;
      clearVehicleListingEditDraft(listingId);
      if (titleAmendRequired && liveTitle) {
        const fullPayload = buildVehicleListingUpdatePayload(
          data,
          categoryId,
          selections,
          false,
          false,
          true,
        );
        const nextTitle =
          typeof fullPayload.title === "string" ? fullPayload.title : undefined;
        if (
          typeof nextTitle === "string" &&
          nextTitle.trim() &&
          nextTitle.trim() !== liveTitle.trim()
        ) {
          const titleResult = await titleAmendService.updateTitle(
            listingId,
            nextTitle,
          );
          if (titleResult.status === "pending-review") {
            setTitleReviewStatus("pending-review");
            setLiveTitle(titleResult.liveTitle);
          }
        }
      }
      if (data.images.length > 0) {
        setSubmitStatus(`Uploading photos (0/${data.images.length})…`);
        try {
          await sellerService.uploadListingImages(listingId, data.images, {
            onProgress: (done, total) => {
              setSubmitStatus(`Uploading photos (${done}/${total})…`);
            },
          });
        } catch {
          setError({
            message:
              "Your listing details were saved, but we could not upload the new photo. Try adding the photo again.",
          });
          return;
        }
      }
      if (submitForReview) {
        setSubmitStatus("Submitting for review…");
        const submitted = await sellerService.submitForReview(listingId);
        if (submitted.data?.status === "flagged") {
          feedback.success(
            "Held for review",
            submitted.data.moderationNotes?.trim() ||
              "An admin will check this car before it can be listed.",
          );
        } else {
          feedback.success(
            "Submitted for review",
            "An admin will check your listing before it goes live.",
          );
        }
      } else {
        feedback.success(
          listingStatus === "draft" || listingStatus === "rejected"
            ? "Draft saved"
            : "Listing updated",
        );
      }
      setSubmitStatus("Finishing…");
      router.push("/account/listings");
    } catch (err) {
      if (detailsSaved) {
        setError({
          message:
            err instanceof Error
              ? err.message
              : "Your listing details were saved, but we could not finish the next step. Try again from My listings.",
        });
        return;
      }
      setError(
        sellerFormErrorFromUnknown(err, "We could not update your listing. Please try again."),
      );
    } finally {
      setSubmitting(false);
      setSubmitStatus(null);
    }
  }

  return (
    <DashboardPageShell
      title="Edit Listing"
      description="Update your listing details. Listings must follow our prohibited items policy."
      loading={loading}
    >
      <ListingSubmitOverlay open={submitting} status={submitStatus} />
      <SellerFormErrorBanner error={error} />
      <p className="mb-4 text-sm text-[hsl(var(--dashboard-sidebar-muted))]">
        Before you save, review our{" "}
        <Link
          href="/policies/prohibited-items"
          className="font-medium text-[hsl(var(--dashboard-accent))] underline"
        >
          Prohibited Items Policy
        </Link>
        . Alcohol, pork, adult items, gambling, intoxicants, weapons, and illegal goods are not
        allowed.
      </p>
      {showDuplicatedBanner && listingStatus === "draft" && (
        <div className="mb-4 flex items-start justify-between gap-3 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
          <p>
            {vehicleInitialData
              ? "This is a new copy — add photos, mileage, and the registration for this vehicle."
              : "This is a new copy — add photos and update the details before publishing."}
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={() => setShowDuplicatedBanner(false)}
            className="h-11 shrink-0"
          >
            Dismiss
          </Button>
        </div>
      )}
      {listingStatus &&
        (listingStatus === "draft" ||
          listingStatus === "pending_review" ||
          listingStatus === "rejected" ||
          listingStatus === "flagged" ||
          listingStatus === "under_investigation") &&
        (moderationNotes || (review?.messages.length ?? 0) > 0) && (
          <Card className="mb-6">
            <h2 className="text-lg font-semibold text-[hsl(var(--dashboard-main-fg))]">
              Admin review feedback
            </h2>
            <p className="mt-1 text-sm text-[hsl(var(--dashboard-sidebar-muted))]">
              {listingStatus === "pending_review" || listingStatus === "flagged"
                ? "Your listing is awaiting admin review. Reply below if you need to clarify anything."
                : listingStatus === "under_investigation"
                  ? "Your listing is under investigation. An admin will follow up shortly."
                : listingStatus === "rejected"
                  ? "Your listing was rejected. Address the feedback below, edit your listing, then resubmit."
                  : "Your listing is pending approval. Reply below if you need to clarify anything after making edits."}
            </p>
            {moderationNotes && (
              <div className="mt-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">
                <p className="font-medium">Latest request</p>
                <p className="mt-1 whitespace-pre-wrap">{moderationNotes}</p>
              </div>
            )}
            <div className="mt-4">
              <ListingReviewThread
                messages={review?.messages ?? []}
                currentUserId={user?.id}
                onSend={handleReviewReply}
                sendLabel="Reply to admin"
                placeholder="Explain what you changed or ask a question…"
              />
            </div>
          </Card>
        )}
      {(initialData || vehicleInitialData) && (
        <Card>
          <ListingFormRouter
            categories={categories}
            disabled={submitting}
            initialCategoryId={initialCategoryId}
            initialStoreId={initialStoreId}
            genericInitialData={initialData ?? undefined}
            vehicleInitialData={vehicleInitialData ?? undefined}
            initialDeliverySelections={deliverySelections}
            existingImages={existingImages}
            listingId={listingId}
            listingStatus={listingStatus ?? undefined}
            deliveryReviewStatus={deliveryReviewStatus}
            priceReviewStatus={priceReviewStatus}
            titleReviewStatus={titleReviewStatus}
            titleAmendRequired={titleAmendRequired}
            liveTitle={liveTitle}
            deliveryReviewNotes={deliveryReviewNotes}
            priceReviewNotes={priceReviewNotes}
            titleReviewNotes={titleReviewNotes}
            submitLabel="Save changes"
            stepSlug={stepSlug}
            onGenericSubmit={(data, intent) => void handleGenericSubmit(data, intent)}
            onVehicleSubmit={(data, intent) => void handleVehicleSubmit(data, intent)}
            onGenericSaveProgress={handleGenericProgress}
            onVehicleSaveProgress={handleVehicleProgress}
            onDeliveryUpdated={({ message }) => {
              feedback.success(message);
              setDeliveryReviewStatus(
                message.includes("pending") ? "pending-review" : "none",
              );
            }}
            onPricingUpdated={({ message, status }) => {
              feedback.success(message);
              if (status === "pending-review")
                setPriceReviewStatus("pending-review");
            }}
            onRemoveExistingImage={(imageId) =>
              void handleRemoveExistingImage(imageId)
            }
            onReorderExistingImages={(images) =>
              void handleReorderExistingImages(images)
            }
            onListingImagesChange={setExistingImages}
            onBoostListing={boostsEnabled ? () => setBoostDialogOpen(true) : undefined}
            removingExistingImageId={removingImageId}
            reorderingImages={reorderingImages}
          />
        </Card>
      )}
      {boostDialogOpen && (
        <ListingBoostDialog
          open
          listingId={listingId}
          source="marketing_hub"
          onClose={() => setBoostDialogOpen(false)}
          onSuccess={() => {
            setBoostDialogOpen(false);
            feedback.success("Boost started", "Your listing boost is being set up.");
          }}
        />
      )}
    </DashboardPageShell>
  );
}
