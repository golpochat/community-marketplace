"use client";

import { useEffect, useRef, useState } from "react";

import { ListingFormSteps } from "@/components/seller/listing-form-steps";
import { SellerFeeNotice } from "@/components/seller/seller-fee-notice";
import { SellerConnectBanner } from "@/components/seller/seller-connect-banner";
import { cn } from "@community-marketplace/ui";
import {
  LISTING_DESCRIPTION_HARD_MAX,
  LISTING_DESCRIPTION_SOFT_MAX,
  LISTING_TITLE_MAX_LENGTH,
  TITLE_AMEND_MIN_SIMILARITY,
  formatListingConditionLabel,
  listingTitleSimilarity,
  listingTitleSuggestionMessage,
  listingTitleValidationMessage,
  normalizeListingTitle,
} from "@community-marketplace/utils";
import { Button, Input, Label, Select } from "@community-marketplace/ui";
import type {
  DeliveryPreview,
  ListingCondition,
  ListingDeliverySelection,
  ListingImage,
  ListingReserveWindowHours,
  PricingPreview,
} from "@community-marketplace/types";
import {
  LISTING_RESERVE_DEFAULT_WINDOW_HOURS,
  LISTING_RESERVE_WINDOW_HOURS,
} from "@community-marketplace/types";
import {
  computeListingPricing,
  MAX_AUTO_APPROVE_DISCOUNT_PERCENT,
  formatCurrency,
} from "@community-marketplace/utils";

import {
  DeliveryOptionsSection,
  type DeliveryFormState,
  deliveryStateFromSelections,
  selectionsFromDeliveryState,
  useDeliveryCatalog,
  validateDeliveryForm,
} from "@/components/seller/delivery-options-section";
import {
  ListingMarketingHub,
  MarketingHubRoot,
} from "@/components/seller/marketing-hub/listing-marketing-hub";
import { DeliveryPreviewModal } from "@/components/seller/DeliveryPreviewModal";
import { PricingPreviewModal } from "@/components/seller/PricingPreviewModal";
import {
  ExistingListingPhotos,
  SelectedFilePreviews,
} from "@/components/seller/listing-image-previews";
import { ListingPreviewDialog } from "@/components/seller/listing-preview-dialog";
import {
  defaultListingLocationFromStore,
  IrelandCountyPlaceFields,
  isCompleteIrelandListingLocation,
} from "@/components/seller/ireland-location-fields";
import {
  clearGenericListingDraft,
  clearGenericListingEditDraft,
  loadGenericListingDraft,
  loadGenericListingEditDraft,
  sanitizeAiPreviews,
  saveGenericListingDraft,
  saveGenericListingEditDraft,
  type ListingAiPreviewMap,
} from "@/lib/listing-form-draft";
import { parseIrelandLocationLabel } from "@/lib/ireland-locations";
import { deliveryService } from "@/services/delivery.service";
import {
  pricingInputFromForm,
  pricingService,
} from "@/services/pricing.service";
import { ListingPhotoPicker } from "@/components/seller/listing-photo-picker";
import { MAX_UPLOAD_FILE_LABEL } from "@community-marketplace/config/constants";
import { prepareListingPhotoFiles } from "@/lib/listing-image-compress";
import {
  MAX_LISTING_IMAGES,
  listingPhotoSlotsHelperText,
  selectListingPhotos,
} from "@/lib/listing-photo-selection";
import {
  listingAllowsReviewSubmitChoices,
  type ListingProgressSaveResult,
  type ListingWizardSubmitIntent,
} from "@/lib/listing-wizard-submit";

const STEPS = ["Details", "Pricing", "Pickup & delivery", "Photos", "Review"];

export type { ListingWizardSubmitIntent };

export interface ListingFormData {
  title: string;
  description: string;
  salePrice: string;
  originalPrice: string;
  /** @deprecated Use salePrice */
  price?: string;
  condition: ListingCondition;
  categoryId: string;
  location: string;
  storeId?: string;
  reserveWindowHours: ListingReserveWindowHours;
  images: File[];
  delivery: DeliveryFormState;
}

type PersistedListingFormData = Omit<ListingFormData, "images">;

const EMPTY_DELIVERY: DeliveryFormState = {
  selectedOptionIds: [],
  customFields: [],
};

const INITIAL: ListingFormData = {
  title: "",
  description: "",
  salePrice: "",
  originalPrice: "",
  condition: "good",
  categoryId: "",
  location: "",
  reserveWindowHours: LISTING_RESERVE_DEFAULT_WINDOW_HOURS,
  images: [],
  delivery: EMPTY_DELIVERY,
};

function normalizeInitialData(
  initial?: Partial<ListingFormData>,
): Partial<ListingFormData> {
  if (!initial) return {};
  const salePrice = initial.salePrice ?? initial.price ?? "";
  const reserveWindowHours =
    initial.reserveWindowHours === 4 ||
    initial.reserveWindowHours === 12 ||
    initial.reserveWindowHours === 24
      ? initial.reserveWindowHours
      : LISTING_RESERVE_DEFAULT_WINDOW_HOURS;
  return {
    ...initial,
    salePrice,
    originalPrice: initial.originalPrice ?? "",
    reserveWindowHours,
  };
}

interface ListingFormProps {
  categories?: Array<{ id: string; name: string }>;
  initialData?: Partial<ListingFormData>;
  /** Storefront county/area — seeds listing location on create. */
  defaultStoreLocation?: string;
  initialDeliverySelections?: ListingDeliverySelection[];
  existingImages?: ListingImage[];
  listingId?: string;
  listingStatus?: string;
  deliveryReviewStatus?: "none" | "pending-review" | "rejected";
  priceReviewStatus?: "none" | "pending-review" | "rejected";
  titleReviewStatus?: "none" | "pending-review" | "rejected";
  titleAmendRequired?: boolean;
  liveTitle?: string;
  deliveryReviewNotes?: string;
  priceReviewNotes?: string;
  titleReviewNotes?: string;
  submitLabel?: string;
  disabled?: boolean;
  onSubmit?: (data: ListingFormData, intent: ListingWizardSubmitIntent) => void;
  /** Save a draft once pickup is complete, and upload photos before Review. */
  onSaveProgress?: (
    data: ListingFormData,
    completedStep: number,
  ) => Promise<ListingProgressSaveResult | void>;
  onDeliveryUpdated?: (result: { status: string; message: string }) => void;
  onPricingUpdated?: (result: { status: string; message: string }) => void;
  onRemoveExistingImage?: (imageId: string) => void | Promise<void>;
  onReorderExistingImages?: (images: ListingImage[]) => void | Promise<void>;
  onListingImagesChange?: (images: ListingImage[]) => void;
  onBoostListing?: () => void;
  removingExistingImageId?: string | null;
  reorderingImages?: boolean;
  /** Deep-link step index from notification `?step=` (0–4). */
  initialStep?: number;
}

export function ListingForm({
  categories = [],
  initialData,
  defaultStoreLocation,
  initialDeliverySelections = [],
  existingImages = [],
  listingId,
  listingStatus,
  deliveryReviewStatus,
  priceReviewStatus,
  titleReviewStatus = "none",
  titleAmendRequired = false,
  liveTitle,
  deliveryReviewNotes,
  priceReviewNotes,
  titleReviewNotes,
  submitLabel = "Save draft",
  disabled = false,
  onSubmit,
  onSaveProgress,
  onDeliveryUpdated,
  onPricingUpdated,
  onRemoveExistingImage,
  onReorderExistingImages,
  onListingImagesChange,
  onBoostListing,
  removingExistingImageId = null,
  reorderingImages = false,
  initialStep,
}: ListingFormProps) {
  const { catalog, loading: catalogLoading } = useDeliveryCatalog();
  const isCreateFlow = !listingId;
  const showReviewChoices = listingAllowsReviewSubmitChoices(
    isCreateFlow,
    listingStatus,
  );
  const draftHydratedRef = useRef(false);
  const suppressDraftPersistRef = useRef(false);
  const locationTouchedRef = useRef(Boolean(initialData?.location?.trim()));
  const pendingSubmitIntentRef =
    useRef<ListingWizardSubmitIntent>("save_draft");

  const [step, setStep] = useState(() => {
    if (
      typeof initialStep === "number" &&
      initialStep >= 0 &&
      initialStep < STEPS.length
    ) {
      return initialStep;
    }
    return 0;
  });
  const [highestCompletedStep, setHighestCompletedStep] = useState(-1);
  const [resumedDraft, setResumedDraft] = useState(false);
  const [aiPreviews, setAiPreviews] = useState<ListingAiPreviewMap>({});
  const [data, setData] = useState<ListingFormData>({
    ...INITIAL,
    ...normalizeInitialData(initialData),
    delivery: EMPTY_DELIVERY,
  });
  const [validationError, setValidationError] = useState<string | null>(null);
  const validationAlertRef = useRef<HTMLParagraphElement>(null);
  const [photosNotice, setPhotosNotice] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [deliveryPreview, setDeliveryPreview] =
    useState<DeliveryPreview | null>(null);
  const [showDeliveryPreview, setShowDeliveryPreview] = useState(false);
  const [deliverySubmitting, setDeliverySubmitting] = useState(false);
  const [pricingPreview, setPricingPreview] = useState<PricingPreview | null>(
    null,
  );
  const [showPricingPreview, setShowPricingPreview] = useState(false);
  const [pricingSubmitting, setPricingSubmitting] = useState(false);
  const [savingProgress, setSavingProgress] = useState(false);

  const isLiveListing =
    listingStatus === "active" || listingStatus === "paused";
  const savesProgress =
    !isLiveListing &&
    (!listingStatus ||
      listingStatus === "draft" ||
      listingStatus === "rejected" ||
      listingStatus === "pending_review");
  const totalPhotoCount = existingImages.length + data.images.length;
  const remainingPhotoSlots = MAX_LISTING_IMAGES - totalPhotoCount;
  const uploadAtCapacity = remainingPhotoSlots <= 0;
  const deliverySeededRef = useRef(false);
  const initialDeliveryKey = initialDeliverySelections
    .map(
      (s) =>
        `${s.deliveryOptionId}:${s.customLabel ?? ""}:${s.customPrice ?? ""}`,
    )
    .join("|");

  useEffect(() => {
    deliverySeededRef.current = false;
  }, [listingId, initialDeliveryKey]);

  useEffect(() => {
    draftHydratedRef.current = false;
    setResumedDraft(false);
  }, [listingId]);

  useEffect(() => {
    if (!validationError) return;
    validationAlertRef.current?.scrollIntoView({ block: "nearest" });
  }, [validationError, step]);

  useEffect(() => {
    if (draftHydratedRef.current) return;
    draftHydratedRef.current = true;
    const draft = listingId
      ? loadGenericListingEditDraft<PersistedListingFormData>(listingId)
      : loadGenericListingDraft<PersistedListingFormData>();
    if (!draft?.data) return;
    // Deep-link ?step= wins over draft step when present.
    if (typeof initialStep !== "number") {
      setStep(Math.min(Math.max(0, draft.step), STEPS.length - 1));
    }
    setHighestCompletedStep(
      Math.min(Math.max(-1, draft.highestCompletedStep), STEPS.length - 1),
    );
    setData((prev) => ({
      ...prev,
      ...draft.data,
      images: prev.images,
    }));
    const restoredAi = sanitizeAiPreviews(draft.aiPreviews);
    if (restoredAi) setAiPreviews(restoredAi);
    if (draft.data.location?.trim()) {
      locationTouchedRef.current = true;
    }
    setResumedDraft(true);
    if (draft.data.delivery?.selectedOptionIds?.length) {
      deliverySeededRef.current = true;
    }
  }, [listingId, initialStep]);

  useEffect(() => {
    if (!isCreateFlow || !defaultStoreLocation) return;
    const seeded = defaultListingLocationFromStore(defaultStoreLocation);
    if (!seeded) return;

    setData((prev) => {
      const currentComplete = isCompleteIrelandListingLocation(prev.location);
      const currentCounty = parseIrelandLocationLabel(prev.location)?.county
        .name;
      if (locationTouchedRef.current && currentComplete) {
        if (currentCounty === seeded.countyName) return prev;
        // Storefront county changed after a completed pick — follow the store.
      }
      if (
        locationTouchedRef.current &&
        currentCounty === seeded.countyName &&
        !currentComplete
      ) {
        return prev;
      }
      if (!prev.location.trim() || currentCounty !== seeded.countyName) {
        return { ...prev, location: seeded.label };
      }
      return prev;
    });
  }, [isCreateFlow, defaultStoreLocation]);

  useEffect(() => {
    if (!draftHydratedRef.current || suppressDraftPersistRef.current) {
      return;
    }
    const { images: _images, ...persistable } = data;
    const timer = window.setTimeout(() => {
      if (suppressDraftPersistRef.current) return;
      const payload = {
        step,
        highestCompletedStep,
        data: persistable,
        aiPreviews,
      };
      if (listingId) {
        saveGenericListingEditDraft(listingId, payload);
      } else {
        saveGenericListingDraft(payload);
      }
    }, 400);
    return () => window.clearTimeout(timer);
  }, [listingId, step, highestCompletedStep, data, aiPreviews]);

  const draftSnapshotRef = useRef({
    listingId,
    step,
    highestCompletedStep,
    data,
    aiPreviews,
  });
  draftSnapshotRef.current = {
    listingId,
    step,
    highestCompletedStep,
    data,
    aiPreviews,
  };
  useEffect(() => {
    return () => {
      if (!draftHydratedRef.current || suppressDraftPersistRef.current) return;
      const snapshot = draftSnapshotRef.current;
      const { images: _images, ...persistable } = snapshot.data;
      const payload = {
        step: snapshot.step,
        highestCompletedStep: snapshot.highestCompletedStep,
        data: persistable,
        aiPreviews: snapshot.aiPreviews,
      };
      if (snapshot.listingId) {
        saveGenericListingEditDraft(snapshot.listingId, payload);
      } else {
        saveGenericListingDraft(payload);
      }
    };
  }, []);

  function discardResumedDraft() {
    suppressDraftPersistRef.current = true;
    if (listingId) {
      clearGenericListingEditDraft(listingId);
    } else {
      clearGenericListingDraft();
    }
    setResumedDraft(false);
    setAiPreviews({});
    locationTouchedRef.current = Boolean(initialData?.location?.trim());
    setStep(
      typeof initialStep === "number" &&
        initialStep >= 0 &&
        initialStep < STEPS.length
        ? initialStep
        : 0,
    );
    setHighestCompletedStep(-1);
    setValidationError(null);
    setPhotosNotice(null);
    setData({
      ...INITIAL,
      ...normalizeInitialData(initialData),
      categoryId: initialData?.categoryId || categories[0]?.id || "",
      delivery: EMPTY_DELIVERY,
      location:
        initialData?.location?.trim() ||
        defaultListingLocationFromStore(defaultStoreLocation)?.label ||
        "",
    });
    deliverySeededRef.current = false;
    // Allow autosave again for the blank / server form
    window.setTimeout(() => {
      suppressDraftPersistRef.current = false;
    }, 0);
  }

  function clearPersistedDraft() {
    suppressDraftPersistRef.current = true;
    if (listingId) {
      clearGenericListingEditDraft(listingId);
    } else {
      clearGenericListingDraft();
    }
    setResumedDraft(false);
    setAiPreviews({});
  }

  useEffect(() => {
    if (catalog.length === 0 || deliverySeededRef.current) return;

    if (initialDeliverySelections.length > 0) {
      setData((prev) => ({
        ...prev,
        delivery: deliveryStateFromSelections(
          catalog,
          initialDeliverySelections,
        ),
      }));
      deliverySeededRef.current = true;
      return;
    }

    const collection = catalog.find((o) => o.zone === "COLLECTION");
    if (collection) {
      setData((prev) => ({
        ...prev,
        delivery: { selectedOptionIds: [collection.id], customFields: [] },
      }));
    }
    deliverySeededRef.current = true;
  }, [catalog, initialDeliverySelections]);

  useEffect(() => {
    const parentCategoryId = initialData?.categoryId;
    if (parentCategoryId) {
      setData((prev) =>
        prev.categoryId === parentCategoryId
          ? prev
          : { ...prev, categoryId: parentCategoryId },
      );
      return;
    }
    if (categories.length > 0) {
      setData((prev) =>
        prev.categoryId ? prev : { ...prev, categoryId: categories[0]!.id },
      );
    }
  }, [categories, initialData?.categoryId]);

  useEffect(() => {
    const nextStoreId = initialData?.storeId;
    if (!nextStoreId) return;
    setData((prev) =>
      prev.storeId === nextStoreId ? prev : { ...prev, storeId: nextStoreId },
    );
  }, [initialData?.storeId]);

  function update(patch: Partial<ListingFormData>) {
    setData((prev) => ({ ...prev, ...patch }));
    setValidationError(null);
  }

  function parseSalePrice(): number | null {
    const trimmed = data.salePrice.trim();
    if (trimmed === "") return null;
    const sale = Number(trimmed);
    return Number.isNaN(sale) ? null : sale;
  }

  function validateStep(stepIndex: number): string | null {
    if (stepIndex === 0) {
      const titleError = listingTitleValidationMessage(data.title);
      if (titleError) return titleError;
      const descriptionLength = data.description.trim().length;
      if (descriptionLength < 10)
        return "Description must be at least 10 characters.";
      if (descriptionLength > LISTING_DESCRIPTION_HARD_MAX) {
        return `Description must be at most ${LISTING_DESCRIPTION_HARD_MAX} characters.`;
      }
    }
    if (stepIndex === 1) {
      const sale = parseSalePrice();
      if (sale == null || sale < 0)
        return "Enter a valid sale price (use 0 for free items).";
      if (sale === 0 && data.originalPrice.trim()) {
        return "Clear the original price for free items.";
      }
      if (sale > 0 && data.originalPrice.trim()) {
        const original = Number(data.originalPrice);
        if (original <= 0) return "Original price must be greater than 0.";
        if (sale >= original)
          return "Sale price must be lower than original price.";
      }
      if (categories.length > 0 && !data.categoryId)
        return "Select a category.";
    }
    if (stepIndex === 2) {
      if (!isCompleteIrelandListingLocation(data.location)) {
        return "Select a county and town/area.";
      }
      return validateDeliveryForm(catalog, data.delivery);
    }
    return null;
  }

  function validateCurrentStep(): string | null {
    return validateStep(step);
  }

  function findInvalidStep(): { index: number; error: string } | null {
    for (let i = 0; i < STEPS.length; i += 1) {
      const error = validateStep(i);
      if (error) return { index: i, error };
    }
    return null;
  }

  function validateAllSteps(): string | null {
    return findInvalidStep()?.error ?? null;
  }

  async function openDeliveryPreviewModal() {
    const error = validateDeliveryForm(catalog, data.delivery);
    if (error) {
      setValidationError(error);
      return;
    }
    if (!listingId) return;
    try {
      const selections = selectionsFromDeliveryState(catalog, data.delivery);
      const preview = await deliveryService.previewUpdate(
        listingId,
        selections,
      );
      setDeliveryPreview(preview);
      setShowDeliveryPreview(true);
    } catch (err) {
      setValidationError(
        err instanceof Error ? err.message : "Failed to load delivery preview",
      );
    }
  }

  async function confirmDeliveryUpdate() {
    if (!listingId) return;
    setDeliverySubmitting(true);
    try {
      const selections = selectionsFromDeliveryState(catalog, data.delivery);
      const result = await deliveryService.updateDelivery(
        listingId,
        selections,
      );
      setShowDeliveryPreview(false);
      onDeliveryUpdated?.({
        status: result.status,
        message:
          result.status === "auto-approved"
            ? "Your delivery changes are live."
            : "Your delivery changes are pending review. Your listing stays published.",
      });
    } catch (err) {
      setValidationError(
        err instanceof Error ? err.message : "Failed to update delivery",
      );
    } finally {
      setDeliverySubmitting(false);
    }
  }

  function buildLocalPricingPreview(): PricingPreview {
    const input = pricingInputFromForm(data.salePrice, data.originalPrice);
    const computed = computeListingPricing(input);
    const proposed = {
      price: computed.price,
      originalPrice: computed.originalPrice,
      salePrice: computed.salePrice,
      discountPercent: computed.discountPercent,
    };
    const wouldRequireReview =
      (computed.discountPercent ?? 0) > MAX_AUTO_APPROVE_DISCOUNT_PERCENT;
    return {
      listingId: listingId ?? "",
      listingTitle: data.title || "Listing",
      listingStatus: listingStatus ?? "draft",
      current: proposed,
      proposed,
      savingsAmount: computed.savingsAmount,
      badgeLabel: computed.badgeLabel,
      wouldRequireReview,
      reviewReasons: wouldRequireReview
        ? [`Discount exceeds ${MAX_AUTO_APPROVE_DISCOUNT_PERCENT}%`]
        : [],
      coverImage: existingImages[0],
    };
  }

  async function openPricingPreviewModal() {
    const invalid = findInvalidStep();
    if (invalid) {
      setStep(invalid.index);
      setValidationError(invalid.error);
      return;
    }

    try {
      const input = pricingInputFromForm(data.salePrice, data.originalPrice);
      if (listingId && isLiveListing) {
        const preview = await pricingService.previewUpdate(listingId, input);
        setPricingPreview({
          ...preview,
          // Prefer currently saved cover; ignore stale API cover when photos were cleared
          // so the modal can show the pending File via draftCoverFile.
          coverImage: existingImages[0] ?? preview.coverImage,
        });
      } else {
        setPricingPreview(buildLocalPricingPreview());
      }
      setShowPricingPreview(true);
    } catch (err) {
      setValidationError(
        err instanceof Error ? err.message : "Failed to load pricing preview",
      );
    }
  }

  async function confirmPricingSave() {
    setPricingSubmitting(true);
    try {
      const input = pricingInputFromForm(data.salePrice, data.originalPrice);
      if (listingId && isLiveListing) {
        const result = await pricingService.updatePricing(listingId, input);
        onPricingUpdated?.({
          status: result.status,
          message:
            result.status === "auto-approved"
              ? "Your price changes are live."
              : "Your price changes are pending review. Buyers still see your current prices.",
        });
      }
      clearPersistedDraft();
      setShowPricingPreview(false);
      onSubmit?.(data, pendingSubmitIntentRef.current);
    } catch (err) {
      setValidationError(
        err instanceof Error ? err.message : "Failed to save pricing",
      );
    } finally {
      setPricingSubmitting(false);
    }
  }

  function shouldSkipPricingPreview(): boolean {
    const sale = parseSalePrice();
    // Free-priced items: no discounts, no review, nothing meaningful to preview.
    if (sale === 0) return true;
    // Draft saves: current and proposed are always identical in the local preview.
    if (!isLiveListing) return true;
    return false;
  }

  function validateSubmitIntent(
    intent: ListingWizardSubmitIntent,
  ): string | null {
    if (intent === "submit_for_review" && totalPhotoCount < 1) {
      return "Add at least one photo before submitting for review.";
    }
    return null;
  }

  async function finalizeSubmit(intent: ListingWizardSubmitIntent) {
    pendingSubmitIntentRef.current = intent;
    const invalid = findInvalidStep();
    if (invalid) {
      setStep(invalid.index);
      setValidationError(invalid.error);
      return;
    }
    const intentError = validateSubmitIntent(intent);
    if (intentError) {
      setValidationError(intentError);
      if (intent === "submit_for_review" && totalPhotoCount < 1) {
        setStep(3);
      }
      return;
    }
    if (shouldSkipPricingPreview()) {
      await confirmPricingSave();
      return;
    }
    await openPricingPreviewModal();
  }

  async function handleNext() {
    const error = validateCurrentStep();
    if (error) {
      setValidationError(error);
      return;
    }
    setValidationError(null);
    const shouldSave =
      Boolean(onSaveProgress) &&
      savesProgress &&
      (step === 2 || (Boolean(listingId) && step === 3));
    if (shouldSave && onSaveProgress) {
      setSavingProgress(true);
      try {
        const result = await onSaveProgress(data, step);
        if (result?.uploadedImages) {
          setData((prev) => ({ ...prev, images: [] }));
        }
        setHighestCompletedStep((prev) => Math.max(prev, step));
        if (result?.leftPage) {
          // Suppress unmount autosave so create draft does not rewrite after parent clear.
          clearPersistedDraft();
          return;
        }
      } catch (err) {
        setValidationError(
          err instanceof Error
            ? err.message
            : "Could not save your draft. Please try again.",
        );
        return;
      } finally {
        setSavingProgress(false);
      }
    }
    setHighestCompletedStep((prev) => Math.max(prev, step));
    if (step < STEPS.length - 1) {
      setStep(step + 1);
      return;
    }
    void finalizeSubmit(showReviewChoices ? "submit_for_review" : "save_draft");
  }

  function handleBack() {
    if (step > 0) setStep(step - 1);
  }

  function handleStepClick(index: number) {
    if (index <= Math.max(step, highestCompletedStep)) {
      setStep(index);
      setValidationError(null);
    }
  }

  function addSelectedImages(selected: File[]) {
    void (async () => {
      const { files, compressedNames, failedNames } =
        await prepareListingPhotoFiles(selected);
      setData((prev) => {
        const slotsLeft =
          MAX_LISTING_IMAGES - existingImages.length - prev.images.length;
        const { accepted, notice } = selectListingPhotos(files, slotsLeft);
        const extras: string[] = [];
        if (compressedNames.length > 0) {
          extras.push(
            `Resized ${compressedNames.length} photo${compressedNames.length === 1 ? '' : 's'} to fit the ${MAX_UPLOAD_FILE_LABEL} limit.`,
          );
        }
        if (failedNames.length > 0) {
          extras.push(
            `Could not shrink ${failedNames.length} photo${failedNames.length === 1 ? '' : 's'}: ${failedNames.join(', ')}.`,
          );
        }
        const combined = [notice, ...extras].filter(Boolean).join(' ');
        setPhotosNotice(combined || null);
        if (accepted.length === 0) {
          return prev;
        }
        return { ...prev, images: [...prev.images, ...accepted] };
      });
      setValidationError(null);
    })();
  }

  function removeSelectedImage(index: number) {
    setData((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index),
    }));
    setValidationError(null);
  }

  function handlePreview() {
    const error = validateCurrentStep();
    if (error) {
      setValidationError(error);
      return;
    }
    setShowPreview(true);
  }

  const saleAmount = parseSalePrice();
  const isFreeListing = saleAmount === 0;
  const titleSuggestion = listingTitleSuggestionMessage(data.title);
  const selectedCategoryName = categories.find(
    (category) => category.id === data.categoryId,
  )?.name;
  const deliverySelections = selectionsFromDeliveryState(
    catalog,
    data.delivery,
  );

  let pricingSummary: ReturnType<typeof computeListingPricing> | null = null;
  try {
    if (data.salePrice.trim() !== "") {
      pricingSummary = computeListingPricing(
        pricingInputFromForm(data.salePrice, data.originalPrice),
      );
    }
  } catch {
    pricingSummary = null;
  }

  return (
    <div className="w-full">
      <ListingFormSteps
        steps={STEPS}
        currentStep={step}
        highestCompletedStep={highestCompletedStep}
        onStepClick={handleStepClick}
      />

      {resumedDraft && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm">
          <div className="min-w-0 space-y-1 text-[hsl(var(--dashboard-main-fg))]">
            <p>
              {isCreateFlow
                ? "Resuming your unfinished listing from this browser"
                : "Resuming unsaved edits from this browser"}
              {data.title.trim() ? (
                <>
                  {" "}
                  (<span className="font-medium">{data.title.trim()}</span>)
                </>
              ) : null}
              .
            </p>
            <p className="text-xs text-[hsl(var(--dashboard-sidebar-muted))]">
              {isCreateFlow
                ? "Photos selected earlier are not stored here — add them again on the Photos step."
                : "New photos you picked earlier need to be chosen again; existing listing photos are still on the listing."}
            </p>
          </div>
          <button
            type="button"
            onClick={discardResumedDraft}
            className="shrink-0 rounded-lg border border-[hsl(var(--dashboard-sidebar-border))] px-3 py-1.5 text-sm font-medium text-[hsl(var(--dashboard-main-fg))] hover:bg-[hsl(var(--dashboard-sidebar-active)/0.35)]"
          >
            {isCreateFlow ? "Start fresh" : "Discard unsaved edits"}
          </button>
        </div>
      )}

      {priceReviewStatus === "pending-review" && (
        <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-900">
          Your price changes are pending admin review. Buyers still see your
          current prices.
        </p>
      )}

      {priceReviewStatus === "rejected" && (
        <p className="mb-4 rounded-lg border border-destructive/20 bg-destructive/10 px-4 py-2 text-sm text-red-900">
          Your last price change was rejected.
          {priceReviewNotes
            ? ` ${priceReviewNotes}`
            : " Adjust your prices and submit again."}
        </p>
      )}

      {titleReviewStatus === "pending-review" && (
        <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-900">
          Your title amendment is pending admin review. Buyers still see the
          live title below.
        </p>
      )}

      {titleReviewStatus === "rejected" && (
        <p className="mb-4 rounded-lg border border-destructive/20 bg-destructive/10 px-4 py-2 text-sm text-red-900">
          Your last title amendment was rejected.
          {titleReviewNotes
            ? ` ${titleReviewNotes}`
            : " Amend the live title and submit again."}
        </p>
      )}

      {deliveryReviewStatus === "pending-review" && (
        <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-900">
          Your delivery changes are pending admin review. Buyers still see your
          current delivery options.
        </p>
      )}

      {deliveryReviewStatus === "rejected" && (
        <p className="mb-4 rounded-lg border border-destructive/20 bg-destructive/10 px-4 py-2 text-sm text-red-900">
          Your last delivery change was rejected.
          {deliveryReviewNotes
            ? ` ${deliveryReviewNotes}`
            : " Update your delivery options and submit again."}
        </p>
      )}

      {validationError && (
        <p
          ref={validationAlertRef}
          className="mb-4 text-sm text-destructive"
          role="alert"
        >
          {validationError}
        </p>
      )}

      {step === 0 && (
        <MarketingHubRoot>
          <div className="space-y-4">
            <div>
              <Label htmlFor="title">
                {titleAmendRequired ? "Proposed title" : "Title"}
              </Label>
              {titleAmendRequired && liveTitle ? (
                <div className="mb-3 mt-1 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-lg border border-[hsl(var(--dashboard-sidebar-border))] bg-[hsl(var(--dashboard-sidebar-active)/0.25)] p-3">
                    <p className="text-xs font-medium uppercase tracking-wide text-[hsl(var(--dashboard-sidebar-muted))]">
                      Live title (buyers see)
                    </p>
                    <p className="mt-1 text-sm font-medium text-[hsl(var(--dashboard-main-fg))]">
                      {liveTitle}
                    </p>
                  </div>
                  <div className="rounded-lg border border-[hsl(var(--dashboard-sidebar-border))] p-3">
                    <p className="text-xs font-medium uppercase tracking-wide text-[hsl(var(--dashboard-sidebar-muted))]">
                      Your amendment
                    </p>
                    <p className="mt-1 text-sm text-[hsl(var(--dashboard-main-fg))]">
                      {data.title.trim() || "—"}
                    </p>
                  </div>
                </div>
              ) : null}
              <Input
                id="title"
                value={data.title}
                maxLength={LISTING_TITLE_MAX_LENGTH}
                disabled={titleReviewStatus === "pending-review"}
                onChange={(e) => update({ title: e.target.value })}
                onBlur={() => {
                  const normalized = normalizeListingTitle(data.title);
                  if (normalized !== data.title) update({ title: normalized });
                }}
                placeholder="What are you selling?"
              />
              <p className="mt-1 text-xs text-[hsl(var(--dashboard-sidebar-muted))]">
                {data.title.trim().length}/{LISTING_TITLE_MAX_LENGTH} characters
                ·
                {titleAmendRequired
                  ? " amend the live title — a full rewrite will be rejected"
                  : " use a clear, descriptive title (at least two words)"}
              </p>
              {titleSuggestion ? (
                <p className="mt-1 text-xs text-amber-700">{titleSuggestion}</p>
              ) : null}
              {titleAmendRequired && liveTitle && data.title.trim() ? (
                <p
                  className={cn(
                    "mt-1 text-xs",
                    listingTitleSimilarity(liveTitle, data.title) >=
                      TITLE_AMEND_MIN_SIMILARITY
                      ? "text-emerald-700"
                      : "text-amber-700",
                  )}
                >
                  Similarity to live title:{" "}
                  {Math.round(
                    listingTitleSimilarity(liveTitle, data.title) * 100,
                  )}
                  % · need at least{" "}
                  {Math.round(TITLE_AMEND_MIN_SIMILARITY * 100)}% to submit as
                  an amendment
                </p>
              ) : null}
              <ListingMarketingHub
                step="details"
                detailsSection="title"
                listingId={listingId}
                title={data.title}
                description={data.description}
                categoryId={data.categoryId || undefined}
                categoryName={
                  categories.find((c) => c.id === data.categoryId)?.name
                }
                condition={data.condition}
                location={data.location}
                price={data.salePrice}
                onAcceptTitle={(next) => update({ title: next })}
                onAcceptDescription={(next) => update({ description: next })}
                aiPreviews={aiPreviews}
                onAiPreviewsChange={setAiPreviews}
              />
            </div>
            <div>
              <Label htmlFor="description">Description</Label>
              <textarea
                id="description"
                value={data.description}
                maxLength={LISTING_DESCRIPTION_HARD_MAX}
                onChange={(e) => update({ description: e.target.value })}
                rows={5}
                className="mt-1 min-h-11 w-full rounded-lg border border-[hsl(var(--dashboard-sidebar-border))] bg-[hsl(var(--dashboard-topbar-bg))] px-3 py-2 text-base text-[hsl(var(--dashboard-main-fg))] focus:border-[hsl(var(--dashboard-accent))] focus:outline-none focus:ring-1 focus:ring-[hsl(var(--dashboard-accent))]"
                placeholder="Describe your item (min. 10 characters)..."
              />
              <p
                className={cn(
                  "mt-1 text-xs",
                  data.description.length > LISTING_DESCRIPTION_SOFT_MAX
                    ? "text-amber-700"
                    : "text-[hsl(var(--dashboard-sidebar-muted))]",
                )}
              >
                {data.description.length}/{LISTING_DESCRIPTION_HARD_MAX}{" "}
                characters
                {data.description.length > LISTING_DESCRIPTION_SOFT_MAX
                  ? ` · recommended max ${LISTING_DESCRIPTION_SOFT_MAX}`
                  : ""}
              </p>
              <ListingMarketingHub
                step="details"
                detailsSection="description"
                listingId={listingId}
                title={data.title}
                description={data.description}
                categoryId={data.categoryId || undefined}
                categoryName={
                  categories.find((c) => c.id === data.categoryId)?.name
                }
                condition={data.condition}
                location={data.location}
                price={data.salePrice}
                onAcceptTitle={(next) => update({ title: next })}
                onAcceptDescription={(next) => update({ description: next })}
                aiPreviews={aiPreviews}
                onAiPreviewsChange={setAiPreviews}
              />
            </div>
            <ListingMarketingHub
              step="details"
              detailsSection="extras"
              listingId={listingId}
              title={data.title}
              description={data.description}
              categoryId={data.categoryId || undefined}
              categoryName={
                categories.find((c) => c.id === data.categoryId)?.name
              }
              condition={data.condition}
              location={data.location}
              price={data.salePrice}
              onAcceptTitle={(next) => update({ title: next })}
              onAcceptDescription={(next) => update({ description: next })}
              aiPreviews={aiPreviews}
              onAiPreviewsChange={setAiPreviews}
            />
          </div>
        </MarketingHubRoot>
      )}

      {step === 1 && (
        <div className="space-y-4">
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <Label htmlFor="salePrice">Sale price (EUR)</Label>
              <button
                type="button"
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                  isFreeListing
                    ? "border-[hsl(var(--dashboard-accent))] bg-[hsl(var(--dashboard-accent))] text-white"
                    : "border-[hsl(var(--dashboard-sidebar-border))] text-[hsl(var(--dashboard-sidebar-muted))] hover:border-[hsl(var(--dashboard-accent))]",
                )}
                onClick={() =>
                  update({
                    salePrice: isFreeListing ? "" : "0",
                    originalPrice: isFreeListing ? data.originalPrice : "",
                  })
                }
              >
                {isFreeListing ? "Free item ✓" : "Mark as free"}
              </button>
            </div>
            <Input
              id="salePrice"
              type="number"
              min="0"
              step="0.01"
              value={data.salePrice}
              onChange={(e) => update({ salePrice: e.target.value })}
              placeholder="0.00"
            />
            <p className="mt-1 text-xs text-[hsl(var(--dashboard-sidebar-muted))]">
              {isFreeListing
                ? "Free-priced items appear with a €0 price. Collection-only pickup is recommended on the next step."
                : "The price buyers will pay. Enter 0 to give the item away for free."}
            </p>
            {!isFreeListing ? <SellerFeeNotice /> : null}
            {!isFreeListing ? (
              <SellerConnectBanner
                className="mt-3"
                listingPriceEur={Number(data.salePrice) || 0}
              />
            ) : null}
          </div>
          {!isFreeListing && (
            <div>
              <Label htmlFor="originalPrice">Original price (optional)</Label>
              <Input
                id="originalPrice"
                type="number"
                min="0"
                step="0.01"
                value={data.originalPrice}
                onChange={(e) => update({ originalPrice: e.target.value })}
                placeholder="Leave blank if not on sale"
              />
              <p className="mt-1 text-xs text-[hsl(var(--dashboard-sidebar-muted))]">
                Set this to show a discount badge when sale price is lower.
              </p>
            </div>
          )}
          {pricingSummary?.hasSaleBadge &&
            pricingSummary.discountPercent != null && (
              <p className="rounded-lg bg-emerald-50 px-4 py-2 text-sm text-emerald-900">
                You are offering {pricingSummary.discountPercent}% OFF
                {pricingSummary.savingsAmount != null
                  ? ` (save ${formatCurrency(pricingSummary.savingsAmount, "EUR")})`
                  : ""}
              </p>
            )}
          {pricingSummary?.discountPercent != null &&
            pricingSummary.discountPercent >
              MAX_AUTO_APPROVE_DISCOUNT_PERCENT && (
              <p className="rounded-lg bg-amber-50 px-4 py-2 text-sm text-amber-900">
                Large discounts may be reviewed by our team before going live
                for buyers.
              </p>
            )}
          {data.originalPrice.trim() &&
            data.salePrice.trim() &&
            Number(data.salePrice) >= Number(data.originalPrice) && (
              <p className="text-sm text-destructive">
                Sale price must be lower than original price.
              </p>
            )}
          <div>
            <Label htmlFor="condition">Condition</Label>
            <Select
              id="condition"
              value={data.condition}
              onChange={(e) =>
                update({ condition: e.target.value as ListingCondition })
              }
            >
              <option value="new">New</option>
              <option value="like_new">Like New</option>
              <option value="good">Good</option>
              <option value="fair">Fair</option>
              <option value="poor">Needs Work</option>
            </Select>
          </div>
          <ListingMarketingHub
            step="pricing"
            listingId={listingId}
            categoryId={data.categoryId || undefined}
            condition={data.condition}
            location={data.location}
            onApplySuggestedPrice={(price) => update({ salePrice: price })}
          />

          <div className="border-t border-[hsl(var(--dashboard-sidebar-border))] pt-6">
            <Label htmlFor="reserveWindowHours">Reserve hold length</Label>
            <Select
              id="reserveWindowHours"
              value={String(data.reserveWindowHours)}
              disabled={disabled || listingStatus === "reserved"}
              onChange={(e) =>
                update({
                  reserveWindowHours: Number(
                    e.target.value,
                  ) as ListingReserveWindowHours,
                })
              }
            >
              {LISTING_RESERVE_WINDOW_HOURS.map((hours) => (
                <option key={hours} value={hours}>
                  {hours} hours after approval
                </option>
              ))}
            </Select>
            <p className="mt-1 text-xs text-[hsl(var(--dashboard-sidebar-muted))]">
              How long a verified buyer can hold this item after you approve
              their request. Reserve is free; they still pay via Buy now.
            </p>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-6">
          <IrelandCountyPlaceFields
            value={data.location}
            disabled={disabled}
            required
            onChange={(next) => {
              locationTouchedRef.current = true;
              update({ location: next.label });
            }}
          />

          <div className="border-t border-[hsl(var(--dashboard-sidebar-border))] pt-6">
            {isFreeListing && (
              <p className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm text-emerald-900">
                Free items work best with <strong>Collection only</strong> —
                buyers pick up at your location with no delivery fee.
              </p>
            )}
            {catalogLoading ? (
              <p className="text-sm text-[hsl(var(--dashboard-sidebar-muted))]">
                Loading delivery options…
              </p>
            ) : (
              <>
                <DeliveryOptionsSection
                  catalog={catalog}
                  value={data.delivery}
                  onChange={(delivery) => update({ delivery })}
                  disabled={disabled}
                />
                {isLiveListing && listingId && (
                  <div className="mt-4 rounded-lg border border-[hsl(var(--dashboard-sidebar-border))] bg-[hsl(var(--dashboard-sidebar-active)/0.35)] p-4">
                    <p className="text-sm text-[hsl(var(--dashboard-main-fg))]">
                      This listing is live. Delivery changes require a preview
                      and may be reviewed before going live for buyers.
                    </p>
                    <Button
                      type="button"
                      className="mt-3"
                      onClick={() => void openDeliveryPreviewModal()}
                      disabled={disabled || deliverySubmitting}
                    >
                      Preview &amp; submit delivery changes
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4">
          <ListingPhotoPicker
            id="images"
            disabled={disabled}
            atCapacity={uploadAtCapacity}
            helperText={listingPhotoSlotsHelperText({
              totalPhotoCount,
              remainingPhotoSlots,
              atCapacity: uploadAtCapacity,
            })}
            notice={photosNotice}
            onFiles={addSelectedImages}
          />
          {existingImages.length > 0 && (
            <ExistingListingPhotos
              images={existingImages}
              onRemove={onRemoveExistingImage}
              removingId={removingExistingImageId}
              removeDisabled={disabled || reorderingImages}
              sortable={!!onReorderExistingImages}
              onReorder={onReorderExistingImages}
              reordering={reorderingImages}
            />
          )}
          {data.images.length > 0 && (
            <SelectedFilePreviews
              files={data.images}
              onRemove={removeSelectedImage}
              onReorder={(files) =>
                setData((prev) => ({ ...prev, images: files }))
              }
              title={
                existingImages.length > 0
                  ? `New photos to upload (${data.images.length})`
                  : `Selected photos (${data.images.length} of ${MAX_LISTING_IMAGES})`
              }
            />
          )}
          {listingId && (
            <ListingMarketingHub
              step="photos"
              listingId={listingId}
              listingStatus={listingStatus}
              images={existingImages}
              onListingImagesChange={onListingImagesChange}
              onBoostListing={onBoostListing}
            />
          )}
        </div>
      )}

      {step === 4 && (
        <div className="space-y-4">
          <p
            className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900"
            role="status"
          >
            {isLiveListing ? (
              <>
                Non-delivery changes will be saved. Use the Pickup &amp;
                delivery step to preview and submit delivery updates separately.
              </>
            ) : showReviewChoices ? (
              <>
                Save as draft keeps this listing private. Submit for review
                sends it to an admin. Buyers see it only after approval.
              </>
            ) : (
              <>
                Your listing will be saved as a <strong>draft</strong>. An
                administrator must approve it before it appears on the public
                marketplace.
              </>
            )}
          </p>
          <div className="space-y-3 rounded-lg border border-[hsl(var(--dashboard-sidebar-border))] bg-[hsl(var(--dashboard-sidebar-active)/0.35)] p-4 text-sm text-[hsl(var(--dashboard-main-fg))]">
            <p>
              <span className="font-medium">Title:</span> {data.title || "—"}
            </p>
            <p className="whitespace-pre-wrap">
              <span className="font-medium">Description:</span>{" "}
              {data.description.trim() || "—"}
            </p>
            <p>
              <span className="font-medium">Price:</span>{" "}
              {isFreeListing
                ? "Free"
                : pricingSummary
                  ? formatCurrency(pricingSummary.price, "EUR")
                  : data.salePrice || "—"}
              {pricingSummary?.hasSaleBadge &&
                pricingSummary.originalPrice != null && (
                  <span className="ml-2 text-[hsl(var(--dashboard-sidebar-muted))] line-through">
                    {formatCurrency(pricingSummary.originalPrice, "EUR")}
                  </span>
                )}
            </p>
            <p>
              <span className="font-medium">Category:</span>{" "}
              {selectedCategoryName || "—"}
            </p>
            <p>
              <span className="font-medium">Condition:</span>{" "}
              {formatListingConditionLabel(data.condition) || "—"}
            </p>
            <p>
              <span className="font-medium">Location:</span>{" "}
              {data.location || "—"}
            </p>
            <p>
              <span className="font-medium">Delivery:</span>{" "}
              {deliverySelections.map((s) => s.label).join(", ") || "—"}
            </p>
            <p>
              <span className="font-medium">Photos:</span>{" "}
              {totalPhotoCount > 0
                ? `${existingImages.length} current, ${data.images.length} new (${totalPhotoCount} total)`
                : "None selected"}
            </p>
          </div>
        </div>
      )}

      <ListingPreviewDialog
        open={showPreview}
        data={data}
        categoryName={selectedCategoryName}
        deliverySelections={deliverySelections}
        existingImages={existingImages}
        notice={
          isLiveListing
            ? "This is a preview of your edits. Delivery changes are submitted from the Pickup & delivery step."
            : "Save as draft keeps this private. Submit for review sends it to an admin. It appears publicly only after approval."
        }
        onClose={() => setShowPreview(false)}
      />

      <PricingPreviewModal
        open={showPricingPreview}
        preview={pricingPreview}
        draftCoverFile={
          existingImages[0] ? null : (data.images[0] ?? null)
        }
        loading={pricingSubmitting}
        onConfirm={() => void confirmPricingSave()}
        onClose={() => setShowPricingPreview(false)}
      />

      <DeliveryPreviewModal
        open={showDeliveryPreview}
        preview={deliveryPreview}
        loading={deliverySubmitting}
        onConfirm={() => void confirmDeliveryUpdate()}
        onClose={() => setShowDeliveryPreview(false)}
      />

      {(step === 2 && !listingId) ||
      (Boolean(listingId) && step === 3 && savesProgress) ? (
        <p className="mt-6 text-sm text-[hsl(var(--dashboard-sidebar-muted))]">
          {step === 2 && !listingId
            ? "Next saves this draft to your account. You can leave and finish it from My listings. Photos are uploaded on the next step."
            : "Next uploads any new photos to your saved draft."}
        </p>
      ) : null}

      <div className="sticky bottom-0 z-20 -mx-4 mt-8 flex flex-col-reverse gap-3 border-t border-[hsl(var(--dashboard-sidebar-border))] bg-[hsl(var(--dashboard-main-bg))] px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_hsl(var(--dashboard-main-bg))] sm:-mx-6 sm:flex-row sm:justify-between sm:px-6">
        <Button
          variant="outline"
          onClick={handleBack}
          disabled={step === 0 || disabled || savingProgress}
          className="h-11 w-full sm:w-auto"
        >
          Back
        </Button>
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:justify-end">
          {step === STEPS.length - 1 && (
            <Button
              type="button"
              variant="outline"
              onClick={handlePreview}
              disabled={disabled || savingProgress}
              className="h-11 w-full sm:w-auto"
            >
              Preview listing
            </Button>
          )}
          {step === STEPS.length - 1 && showReviewChoices ? (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={() => void finalizeSubmit("save_draft")}
                disabled={
                  disabled ||
                  catalogLoading ||
                  pricingSubmitting ||
                  savingProgress
                }
                className="h-11 w-full sm:w-auto"
              >
                Save as draft
              </Button>
              <Button
                type="button"
                onClick={() => void finalizeSubmit("submit_for_review")}
                disabled={
                  disabled ||
                  catalogLoading ||
                  pricingSubmitting ||
                  savingProgress
                }
                className="h-11 w-full sm:w-auto"
              >
                Save and submit for review
              </Button>
            </>
          ) : (
            <Button
              onClick={() => void handleNext()}
              disabled={
                disabled ||
                catalogLoading ||
                pricingSubmitting ||
                savingProgress
              }
              className="h-11 w-full sm:w-auto"
            >
              {savingProgress
                ? "Saving draft…"
                : step === STEPS.length - 1
                  ? submitLabel
                  : "Next"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
