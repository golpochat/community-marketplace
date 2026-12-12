"use client";

import { useEffect, useRef, useState } from "react";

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
import { ListingFormSteps } from "@/components/seller/listing-form-steps";
import { SellerConnectBanner } from "@/components/seller/seller-connect-banner";
import { SellerFeeNotice } from "@/components/seller/seller-fee-notice";
import { Button, Input, Label, Select, cn } from "@community-marketplace/ui";
import {
  computeListingPricing,
  formatCurrency,
  MAX_AUTO_APPROVE_DISCOUNT_PERCENT,
  TITLE_AMEND_MIN_SIMILARITY,
  buildVehicleDisplayTitle,
  listingTitleSimilarity,
  normalizeIrishRegistration,
  vehicleReadyToDriveAllowed,
} from "@community-marketplace/utils";

import { DeliveryPreviewModal } from "@/components/seller/DeliveryPreviewModal";
import {
  ListingMarketingHub,
  MarketingHubRoot,
} from "@/components/seller/marketing-hub/listing-marketing-hub";
import { PricingPreviewModal } from "@/components/seller/PricingPreviewModal";
import { ListingPreviewDialog } from "@/components/seller/listing-preview-dialog";
import type { ListingFormData } from "@/components/seller/listing-form";
import {
  ExistingListingPhotos,
  SelectedFilePreviews,
} from "@/components/seller/listing-image-previews";
import { ListingMediaImage } from "@/components/listings/listing-media-image";
import {
  defaultListingLocationFromStore,
  IrelandCountyPlaceFields,
  isCompleteIrelandListingLocation,
} from "@/components/seller/ireland-location-fields";
import {
  clearVehicleListingDraft,
  clearVehicleListingEditDraft,
  loadVehicleListingDraft,
  loadVehicleListingEditDraft,
  sanitizeAiPreviews,
  saveVehicleListingDraft,
  saveVehicleListingEditDraft,
  type ListingAiPreviewMap,
} from "@/lib/listing-form-draft";
import { parseIrelandLocationLabel } from "@/lib/ireland-locations";
import { deliveryService } from "@/services/delivery.service";
import {
  pricingInputFromForm,
  pricingService,
} from "@/services/pricing.service";
import {
  buildVehicleDeliverySelections,
  inferVehicleDeliveryMode,
  vehicleDeliveryFeesFromSelections,
  VEHICLE_DELIVERY_PRESETS,
  type VehicleDeliveryMode,
} from "@/components/seller/vehicle-delivery.helpers";
import {
  VehicleHybridSelect,
  VehicleMakeModelFields,
} from "@/components/seller/vehicle-hybrid-select";
import { useDeliveryCatalog } from "@/components/seller/delivery-options-section";
import {
  VEHICLE_AUCTION_GRADES,
  VEHICLE_BODY_TYPES,
  VEHICLE_COLOURS,
  VEHICLE_CONDITION_OPTIONS,
  VEHICLE_DOORS,
  VEHICLE_ENGINE_SIZES,
  VEHICLE_FUEL_TYPES,
  VEHICLE_MAKES,
  VEHICLE_SEATS,
  VEHICLE_TRANSMISSIONS,
  VEHICLE_TRIMS,
  buildVehicleListingTitle,
  modelsForMake,
  vehicleYearOptions,
} from "@/lib/vehicle-catalog";
import {
  buildVehicleDescription,
  vehicleAttributesFromForm,
} from "@/lib/vehicle-listing-payload";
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

export type { ListingWizardSubmitIntent };

const STEPS = [
  "Overview",
  "Technical",
  "Registration",
  "Condition",
  "Price & delivery",
  "Photos",
  "Review",
] as const;

export interface VehicleFormData {
  categoryId: string;
  storeId?: string;
  location: string;
  make: string;
  model: string;
  year: string;
  bodyType: string;
  trim: string;
  color: string;
  engineSize: string;
  fuelType: string;
  transmission: string;
  mileage: string;
  mileageUnit: "km" | "mi";
  chassis: string;
  registration: string;
  seats: string;
  doors: string;
  vin: string;
  nctExpiry: string;
  roadTaxExpiry: string;
  readyToDrive: boolean;
  suitableForTaxi: boolean;
  owners: string;
  auctionGrade: string;
  condition: ListingCondition | "";
  customCondition: string;
  sellerNotes: string;
  salePrice: string;
  originalPrice: string;
  reserveWindowHours: ListingReserveWindowHours;
  deliveryMode: VehicleDeliveryMode;
  customDeliveryLabel: string;
  feeDublin: string;
  feeIreland: string;
  images: File[];
}

type PersistedVehicleFormData = Omit<VehicleFormData, "images">;

const INITIAL: VehicleFormData = {
  categoryId: "",
  location: "",
  make: "",
  model: "",
  year: "",
  bodyType: "",
  trim: "",
  color: "",
  engineSize: "",
  fuelType: "",
  transmission: "",
  mileage: "",
  mileageUnit: "km",
  chassis: "",
  registration: "",
  seats: "",
  doors: "",
  vin: "",
  nctExpiry: "",
  roadTaxExpiry: "",
  readyToDrive: false,
  suitableForTaxi: false,
  owners: "",
  auctionGrade: "",
  condition: "",
  customCondition: "",
  sellerNotes: "",
  salePrice: "",
  originalPrice: "",
  reserveWindowHours: LISTING_RESERVE_DEFAULT_WINDOW_HOURS,
  deliveryMode: "collection",
  customDeliveryLabel: "",
  feeDublin: "",
  feeIreland: "",
  images: [],
};

interface VehicleListingFormProps {
  categoryId: string;
  initialData?: Partial<VehicleFormData>;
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
  onSubmit?: (data: VehicleFormData, intent: ListingWizardSubmitIntent) => void;
  /** Save a draft once price and delivery are complete, and upload photos before Review. */
  onSaveProgress?: (
    data: VehicleFormData,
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
  /** Deep-link step index from notification `?step=`. */
  initialStep?: number;
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1 text-xs text-destructive">{message}</p>;
}

export function VehicleListingForm({
  categoryId,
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
}: VehicleListingFormProps) {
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
  const [data, setData] = useState<VehicleFormData>({
    ...INITIAL,
    ...initialData,
    categoryId,
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [validationError, setValidationError] = useState<string | null>(null);
  const validationAlertRef = useRef<HTMLParagraphElement>(null);
  const [photosNotice, setPhotosNotice] = useState<string | null>(null);
  const [deliveryPreview, setDeliveryPreview] =
    useState<DeliveryPreview | null>(null);
  const [showDeliveryPreview, setShowDeliveryPreview] = useState(false);
  const [deliverySubmitting, setDeliverySubmitting] = useState(false);
  const [pricingPreview, setPricingPreview] = useState<PricingPreview | null>(
    null,
  );
  const [showPricingPreview, setShowPricingPreview] = useState(false);
  const [showListingPreview, setShowListingPreview] = useState(false);
  const [pricingSubmitting, setPricingSubmitting] = useState(false);
  const [savingProgress, setSavingProgress] = useState(false);

  const deliverySeededRef = useRef(false);
  const initialDeliveryKey = initialDeliverySelections
    .map((s) => `${s.deliveryOptionId}:${s.customPrice ?? ""}`)
    .join("|");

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
  const yearOptions = vehicleYearOptions();

  function deliverySelectionsArgs() {
    return [
      catalog,
      data.deliveryMode,
      data.feeDublin,
      data.feeIreland,
      data.customDeliveryLabel,
    ] as const;
  }

  function handleConditionChange(value: string) {
    const preset = VEHICLE_CONDITION_OPTIONS.find((o) => o.value === value);
    if (preset) {
      update({ condition: preset.value, customCondition: "" });
      return;
    }
    update({ condition: "", customCondition: value });
  }

  function conditionDisplayValue(): string {
    if (data.customCondition.trim()) return data.customCondition.trim();
    return data.condition;
  }

  function handleDeliveryChange(value: string) {
    const preset = VEHICLE_DELIVERY_PRESETS.find((p) => p.value === value);
    if (preset) {
      update({ deliveryMode: preset.value, customDeliveryLabel: "" });
      return;
    }
    update({ deliveryMode: "custom", customDeliveryLabel: value });
  }

  function deliveryDisplayValue(): string {
    if (data.deliveryMode === "custom") return data.customDeliveryLabel;
    return data.deliveryMode;
  }

  useEffect(() => {
    setData((prev) => ({ ...prev, categoryId }));
  }, [categoryId]);

  useEffect(() => {
    if (!validationError) return;
    validationAlertRef.current?.scrollIntoView({ block: "nearest" });
  }, [validationError, step]);

  useEffect(() => {
    const nextStoreId = initialData?.storeId;
    if (!nextStoreId) return;
    setData((prev) =>
      prev.storeId === nextStoreId ? prev : { ...prev, storeId: nextStoreId },
    );
  }, [initialData?.storeId]);

  useEffect(() => {
    draftHydratedRef.current = false;
    setResumedDraft(false);
  }, [listingId]);

  useEffect(() => {
    if (draftHydratedRef.current) return;
    draftHydratedRef.current = true;
    const draft = listingId
      ? loadVehicleListingEditDraft<PersistedVehicleFormData>(listingId)
      : loadVehicleListingDraft<PersistedVehicleFormData>();
    if (!draft?.data) return;
    if (typeof initialStep !== "number") {
      setStep(Math.min(Math.max(0, draft.step), STEPS.length - 1));
    }
    setHighestCompletedStep(
      Math.min(Math.max(-1, draft.highestCompletedStep), STEPS.length - 1),
    );
    setData((prev) => ({
      ...prev,
      ...draft.data,
      categoryId: draft.data.categoryId || categoryId || prev.categoryId,
      images: prev.images,
    }));
    const restoredAi = sanitizeAiPreviews(draft.aiPreviews);
    if (restoredAi) setAiPreviews(restoredAi);
    if (draft.data.location?.trim()) {
      locationTouchedRef.current = true;
    }
    setResumedDraft(true);
  }, [listingId, categoryId, initialStep]);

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
        saveVehicleListingEditDraft(listingId, payload);
      } else {
        saveVehicleListingDraft(payload);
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
        saveVehicleListingEditDraft(snapshot.listingId, payload);
      } else {
        saveVehicleListingDraft(payload);
      }
    };
  }, []);

  function discardResumedDraft() {
    suppressDraftPersistRef.current = true;
    if (listingId) {
      clearVehicleListingEditDraft(listingId);
    } else {
      clearVehicleListingDraft();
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
      ...initialData,
      categoryId: initialData?.categoryId || categoryId,
    });
    deliverySeededRef.current = false;
    window.setTimeout(() => {
      suppressDraftPersistRef.current = false;
    }, 0);
  }

  function clearPersistedDraft() {
    suppressDraftPersistRef.current = true;
    if (listingId) {
      clearVehicleListingEditDraft(listingId);
    } else {
      clearVehicleListingDraft();
    }
    setResumedDraft(false);
    setAiPreviews({});
  }

  useEffect(() => {
    deliverySeededRef.current = false;
  }, [listingId, initialDeliveryKey]);

  useEffect(() => {
    if (deliverySeededRef.current || initialDeliverySelections.length === 0)
      return;
    const mode = inferVehicleDeliveryMode(initialDeliverySelections);
    const fees = vehicleDeliveryFeesFromSelections(initialDeliverySelections);
    setData((prev) => ({
      ...prev,
      deliveryMode: mode,
      feeDublin: fees.dublin,
      feeIreland: fees.ireland,
      customDeliveryLabel: fees.customLabel,
    }));
    deliverySeededRef.current = true;
  }, [initialDeliverySelections]);

  function update(patch: Partial<VehicleFormData>) {
    setData((prev) => {
      const next = { ...prev, ...patch };
      if (patch.make != null && patch.make !== prev.make) {
        next.model = "";
      }
      return next;
    });
    setFieldErrors({});
    setValidationError(null);
  }

  function validateRequiredFields(): Record<string, string> {
    const errors: Record<string, string> = {};
    if (!data.make.trim()) errors.make = "Select a make";
    if (!data.model.trim()) errors.model = "Select a model";
    if (!data.year.trim()) errors.year = "Select a year";
    if (!data.fuelType.trim()) errors.fuelType = "Select fuel type";
    if (!data.transmission.trim()) errors.transmission = "Select transmission";
    if (!data.mileage.trim()) errors.mileage = "Enter mileage";
    else if (Number.isNaN(Number(data.mileage)) || Number(data.mileage) < 0)
      errors.mileage = "Enter a valid mileage";
    if (!data.salePrice.trim()) errors.salePrice = "Enter a price";
    else if (Number.isNaN(Number(data.salePrice)) || Number(data.salePrice) < 0)
      errors.salePrice = "Enter a valid price";
    if (data.registration.trim() && !normalizeIrishRegistration(data.registration)) {
      errors.registration = "Enter the plate number, such as 201-D-35027.";
    }
    return errors;
  }

  function validateStep(stepIndex: number): Record<string, string> {
    const errors: Record<string, string> = {};
    if (stepIndex === 0) {
      if (!data.make.trim()) errors.make = "Select a make";
      if (!data.model.trim()) errors.model = "Select a model";
      if (!data.year.trim()) errors.year = "Select a year";
    }
    if (stepIndex === 1) {
      if (!data.fuelType.trim()) errors.fuelType = "Select fuel type";
      if (!data.transmission.trim())
        errors.transmission = "Select transmission";
      if (!data.mileage.trim()) errors.mileage = "Enter mileage";
      else if (Number.isNaN(Number(data.mileage)) || Number(data.mileage) < 0)
        errors.mileage = "Enter a valid mileage";
    }
    if (stepIndex === 2 && data.registration.trim() && !normalizeIrishRegistration(data.registration)) {
      errors.registration = "Enter the plate number, such as 201-D-35027.";
    }
    if (stepIndex === 4) {
      if (!data.salePrice.trim()) errors.salePrice = "Enter a price";
      else if (
        Number.isNaN(Number(data.salePrice)) ||
        Number(data.salePrice) < 0
      )
        errors.salePrice = "Enter a valid price";
      if (data.originalPrice.trim()) {
        const sale = Number(data.salePrice);
        const original = Number(data.originalPrice);
        if (original <= 0)
          errors.originalPrice = "Original price must be greater than 0";
        else if (sale >= original)
          errors.originalPrice = "Discount price must be lower than original";
      }
      if (!isCompleteIrelandListingLocation(data.location)) {
        errors.location = "Select a county and town/area";
      }
    }
    return errors;
  }

  function firstIncompleteStep(): number | null {
    for (const index of [0, 1, 2, 4]) {
      if (Object.keys(validateStep(index)).length > 0) return index;
    }
    if (!isCompleteIrelandListingLocation(data.location)) return 4;
    return null;
  }

  function validateAllSteps(): string | null {
    const errors = validateRequiredFields();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return "Complete all required fields before publishing.";
    }
    if (!isCompleteIrelandListingLocation(data.location)) {
      return "Select a county and town/area.";
    }
    return null;
  }

  async function openDeliveryPreviewModal() {
    if (!listingId || catalog.length === 0) return;
    try {
      const selections = buildVehicleDeliverySelections(
        ...deliverySelectionsArgs(),
      );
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
      const selections = buildVehicleDeliverySelections(
        ...deliverySelectionsArgs(),
      );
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
            : "Your delivery changes are pending review.",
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
    const attrs = vehicleAttributesFromForm(data);
    return {
      listingId: listingId ?? "",
      listingTitle:
        buildVehicleDisplayTitle(attrs.year, attrs.make, attrs.model, attrs) ||
        buildVehicleListingTitle(attrs.year, attrs.make, attrs.model),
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
              : "Your price changes are pending review.",
        });
      }
      setShowPricingPreview(false);
      clearPersistedDraft();
      onSubmit?.(data, pendingSubmitIntentRef.current);
    } catch (err) {
      setValidationError(
        err instanceof Error ? err.message : "Failed to save pricing",
      );
    } finally {
      setPricingSubmitting(false);
    }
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
    const stepError = validateAllSteps();
    if (stepError) {
      const index = firstIncompleteStep();
      if (index != null) setStep(index);
      setValidationError(stepError);
      return;
    }
    const intentError = validateSubmitIntent(intent);
    if (intentError) {
      setValidationError(intentError);
      if (intent === "submit_for_review" && totalPhotoCount < 1) {
        setStep(5);
      }
      return;
    }
    const sale = Number(data.salePrice);
    if (sale > 0 && isLiveListing) {
      try {
        const input = pricingInputFromForm(data.salePrice, data.originalPrice);
        const preview = await pricingService.previewUpdate(listingId!, input);
        setPricingPreview({
          ...preview,
          // Prefer currently saved cover; ignore API cover when photos were cleared
          // so the modal can show the pending File via draftCoverFile.
          coverImage: existingImages[0] ?? preview.coverImage,
        });
        setShowPricingPreview(true);
        return;
      } catch {
        setPricingPreview(buildLocalPricingPreview());
        setShowPricingPreview(true);
        return;
      }
    }
    await confirmPricingSave();
  }

  async function handleNext() {
    const errors = validateStep(step);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    const shouldSave =
      Boolean(onSaveProgress) &&
      savesProgress &&
      (step === 4 || (Boolean(listingId) && step === 5));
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
      setFieldErrors({});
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
            `Resized ${compressedNames.length} photo${compressedNames.length === 1 ? "" : "s"} to fit the ${MAX_UPLOAD_FILE_LABEL} limit.`,
          );
        }
        if (failedNames.length > 0) {
          extras.push(
            `Could not shrink ${failedNames.length} photo${failedNames.length === 1 ? "" : "s"}: ${failedNames.join(", ")}.`,
          );
        }
        const combined = [notice, ...extras].filter(Boolean).join(" ");
        setPhotosNotice(combined || null);
        if (accepted.length === 0) return prev;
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
    setPhotosNotice(null);
    setValidationError(null);
  }

  const attrs = vehicleAttributesFromForm(data);
  const previewTitle =
    buildVehicleDisplayTitle(
      attrs.year ?? attrs.yearText,
      attrs.make,
      attrs.model,
      attrs,
    ) ||
    buildVehicleListingTitle(
      attrs.year ?? attrs.yearText,
      attrs.make,
      attrs.model,
    );
  let pricingSummary: ReturnType<typeof computeListingPricing> | null = null;
  try {
    if (data.salePrice.trim()) {
      pricingSummary = computeListingPricing(
        pricingInputFromForm(data.salePrice, data.originalPrice),
      );
    }
  } catch {
    pricingSummary = null;
  }

  const deliveryLabels: Record<
    Exclude<VehicleDeliveryMode, "custom">,
    string
  > = {
    collection: "Collection only",
    delivery: "Delivery available",
    both: "Delivery & collection",
  };
  const reviewDeliveryLabel =
    data.deliveryMode === "custom"
      ? data.customDeliveryLabel
      : deliveryLabels[
          data.deliveryMode as Exclude<VehicleDeliveryMode, "custom">
        ];

  const resumeTitle =
    [data.year, data.make, data.model].filter(Boolean).join(" ").trim() ||
    previewTitle;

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
                ? "Resuming your unfinished vehicle listing from this browser"
                : "Resuming unsaved vehicle edits from this browser"}
              {resumeTitle ? (
                <>
                  {" "}
                  (<span className="font-medium">{resumeTitle}</span>)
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
        <div className="space-y-4">
          <VehicleMakeModelFields
            make={data.make}
            model={data.model}
            makes={VEHICLE_MAKES}
            modelsForMake={modelsForMake}
            onMakeChange={(make) => update({ make, model: "" })}
            onModelChange={(model) => update({ model })}
            disabled={disabled}
            makeRequired
            modelRequired
            makeError={fieldErrors.make}
            modelError={fieldErrors.model}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <VehicleHybridSelect
              id="year"
              label="Year"
              value={data.year}
              options={yearOptions}
              onChange={(year) => update({ year })}
              disabled={disabled}
              required
              error={fieldErrors.year}
              emptyLabel="Select year"
              customPlaceholder="Enter year"
            />
            <VehicleHybridSelect
              id="bodyType"
              label="Body type"
              value={data.bodyType}
              options={VEHICLE_BODY_TYPES}
              onChange={(bodyType) => update({ bodyType })}
              disabled={disabled}
              emptyLabel="Select body type"
              customPlaceholder="Enter body type"
            />
          </div>
          <VehicleHybridSelect
            id="color"
            label="Colour"
            value={data.color}
            options={VEHICLE_COLOURS}
            onChange={(color) => update({ color })}
            disabled={disabled}
            emptyLabel="Select colour"
            customPlaceholder="Enter colour"
          />
          <VehicleHybridSelect
            id="trim"
            label="Trim"
            value={data.trim}
            options={VEHICLE_TRIMS}
            onChange={(trim) => update({ trim })}
            disabled={disabled}
            emptyLabel="Select trim"
            customPlaceholder="Enter trim, such as GR Sport"
          />
          {titleAmendRequired && liveTitle ? (
            <div className="grid gap-3 sm:grid-cols-2">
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
                  Proposed from vehicle details
                </p>
                <p className="mt-1 text-sm text-[hsl(var(--dashboard-main-fg))]">
                  {previewTitle || "—"}
                </p>
              </div>
            </div>
          ) : null}
          {previewTitle && !titleAmendRequired && (
            <p className="text-sm text-[hsl(var(--dashboard-sidebar-muted))]">
              Buyers will see:{" "}
              <span className="font-medium text-[hsl(var(--dashboard-main-fg))]">
                {previewTitle}
              </span>
            </p>
          )}
          {titleAmendRequired && liveTitle && previewTitle ? (
            <p
              className={cn(
                "text-xs",
                listingTitleSimilarity(liveTitle, previewTitle) >=
                  TITLE_AMEND_MIN_SIMILARITY
                  ? "text-emerald-700"
                  : "text-amber-700",
              )}
            >
              Similarity to live title:{" "}
              {Math.round(
                listingTitleSimilarity(liveTitle, previewTitle) * 100,
              )}
              % · need at least {Math.round(TITLE_AMEND_MIN_SIMILARITY * 100)}%
              to submit as an amendment
              {titleReviewStatus === "pending-review"
                ? " · amendment already pending review"
                : ""}
              {titleReviewStatus === "rejected" && titleReviewNotes
                ? ` · last rejection: ${titleReviewNotes}`
                : ""}
            </p>
          ) : null}
        </div>
      )}

      {step === 1 && (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <VehicleHybridSelect
              id="engineSize"
              label="Engine size (L)"
              value={data.engineSize}
              options={VEHICLE_ENGINE_SIZES}
              onChange={(engineSize) => update({ engineSize })}
              disabled={disabled}
              emptyLabel="Select engine size"
              customPlaceholder="Enter engine size"
              formatOption={(v) => `${v} L`}
            />
            <VehicleHybridSelect
              id="fuelType"
              label="Fuel type"
              value={data.fuelType}
              options={VEHICLE_FUEL_TYPES}
              onChange={(fuelType) => update({ fuelType })}
              disabled={disabled}
              required
              error={fieldErrors.fuelType}
              emptyLabel="Select fuel type"
              customPlaceholder="Enter fuel type"
            />
          </div>
          <VehicleHybridSelect
            id="transmission"
            label="Transmission"
            value={data.transmission}
            options={VEHICLE_TRANSMISSIONS}
            onChange={(transmission) => update({ transmission })}
            disabled={disabled}
            required
            error={fieldErrors.transmission}
            emptyLabel="Select transmission"
            customPlaceholder="Enter transmission"
          />
          <div>
            <Label htmlFor="mileage">Mileage *</Label>
            <div className="flex gap-2">
              <Input
                id="mileage"
                type="number"
                min="0"
                value={data.mileage}
                onChange={(e) => update({ mileage: e.target.value })}
                placeholder="e.g. 85000"
                disabled={disabled}
                className="flex-1"
              />
              <div className="flex rounded-lg border border-[hsl(var(--dashboard-sidebar-border))] p-0.5">
                {(["km", "mi"] as const).map((unit) => (
                  <button
                    key={unit}
                    type="button"
                    className={cn(
                      "rounded-md px-3 py-2 text-xs font-medium",
                      data.mileageUnit === unit
                        ? "bg-[hsl(var(--dashboard-accent))] text-white"
                        : "text-[hsl(var(--dashboard-sidebar-muted))]",
                    )}
                    onClick={() => update({ mileageUnit: unit })}
                    disabled={disabled}
                  >
                    {unit}
                  </button>
                ))}
              </div>
            </div>
            <FieldError message={fieldErrors.mileage} />
          </div>
          <div>
            <Label htmlFor="chassis">Chassis code</Label>
            <Input
              id="chassis"
              value={data.chassis}
              onChange={(e) => update({ chassis: e.target.value })}
              placeholder="e.g. ZE2"
              disabled={disabled}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <VehicleHybridSelect
              id="seats"
              label="Seats"
              value={data.seats}
              options={VEHICLE_SEATS}
              onChange={(seats) => update({ seats })}
              disabled={disabled}
              emptyLabel="Select seats"
              customPlaceholder="Enter seats"
            />
            <VehicleHybridSelect
              id="doors"
              label="Doors"
              value={data.doors}
              options={VEHICLE_DOORS}
              onChange={(doors) => update({ doors })}
              disabled={disabled}
              emptyLabel="Select doors"
              customPlaceholder="Enter doors"
            />
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <div>
            <Label htmlFor="registration">Registration number</Label>
            <Input
              id="registration"
              value={data.registration}
              onChange={(e) => update({ registration: e.target.value })}
              placeholder="201-D-35027"
              disabled={disabled}
              className="uppercase"
              autoCapitalize="characters"
            />
            <p className="mt-1 text-sm text-[hsl(var(--dashboard-sidebar-muted))]">
              The number on the plate. Buyers do not see it. We use it to tell this car from another one, including if you sell it again later.
            </p>
            <FieldError message={fieldErrors.registration} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="nctExpiry">NCT expiry</Label>
              <Input
                id="nctExpiry"
                type="month"
                value={data.nctExpiry}
                onChange={(e) => {
                  const nctExpiry = e.target.value;
                  update({
                    nctExpiry,
                    readyToDrive: vehicleReadyToDriveAllowed(
                      nctExpiry,
                      data.roadTaxExpiry,
                    )
                      ? data.readyToDrive
                      : false,
                  });
                }}
                disabled={disabled}
              />
            </div>
            <div>
              <Label htmlFor="roadTaxExpiry">Road tax expiry</Label>
              <Input
                id="roadTaxExpiry"
                type="month"
                value={data.roadTaxExpiry}
                onChange={(e) => {
                  const roadTaxExpiry = e.target.value;
                  update({
                    roadTaxExpiry,
                    readyToDrive: vehicleReadyToDriveAllowed(
                      data.nctExpiry,
                      roadTaxExpiry,
                    )
                      ? data.readyToDrive
                      : false,
                  });
                }}
                disabled={disabled}
              />
            </div>
          </div>
          <VehicleReadinessFields
            readyToDrive={data.readyToDrive}
            suitableForTaxi={data.suitableForTaxi}
            readyToDriveAllowed={vehicleReadyToDriveAllowed(
              data.nctExpiry,
              data.roadTaxExpiry,
            )}
            disabled={disabled}
            onReadyToDriveChange={(readyToDrive) => update({ readyToDrive })}
            onSuitableForTaxiChange={(suitableForTaxi) =>
              update({ suitableForTaxi })
            }
          />
          <div>
            <Label htmlFor="vin">VIN (optional)</Label>
            <Input
              id="vin"
              value={data.vin}
              onChange={(e) => update({ vin: e.target.value.toUpperCase() })}
              maxLength={17}
              placeholder="17-character VIN"
              disabled={disabled}
            />
            <p className="mt-1 text-xs text-[hsl(var(--dashboard-sidebar-muted))]">
              Optional. Helps prevent the same car being listed twice. Each
              vehicle needs its own listing.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="owners">Previous owners</Label>
              <Input
                id="owners"
                type="number"
                min="0"
                max="20"
                value={data.owners}
                onChange={(e) => update({ owners: e.target.value })}
                disabled={disabled}
              />
            </div>
            <VehicleHybridSelect
              id="auctionGrade"
              label="Auction grade"
              value={data.auctionGrade}
              options={VEHICLE_AUCTION_GRADES}
              onChange={(auctionGrade) => update({ auctionGrade })}
              disabled={disabled}
              emptyLabel="Select grade"
              customPlaceholder="Enter auction grade"
            />
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4">
          <VehicleHybridSelect
            id="condition"
            label="Condition"
            value={conditionDisplayValue()}
            options={VEHICLE_CONDITION_OPTIONS.map((o) => o.value)}
            formatOption={(value) =>
              VEHICLE_CONDITION_OPTIONS.find((o) => o.value === value)?.label ??
              value
            }
            onChange={handleConditionChange}
            disabled={disabled}
            emptyLabel="Select condition"
            customPlaceholder="Describe condition"
          />
          <div>
            <Label htmlFor="sellerNotes">Seller notes</Label>
            <textarea
              id="sellerNotes"
              value={data.sellerNotes}
              onChange={(e) => update({ sellerNotes: e.target.value })}
              rows={5}
              disabled={disabled}
              className="mt-1 w-full rounded-lg border border-[hsl(var(--dashboard-sidebar-border))] bg-[hsl(var(--dashboard-topbar-bg))] px-3 py-2 text-sm"
              placeholder="Service history, extras, known issues…"
            />
            <MarketingHubRoot>
              <ListingMarketingHub
                step="details"
                detailsSection="description"
                listingId={listingId}
                title={previewTitle || ""}
                description={data.sellerNotes}
                categoryId={data.categoryId || undefined}
                categoryName="Vehicles"
                condition={data.condition || data.customCondition || undefined}
                location={data.location}
                price={data.salePrice}
                hiddenTasks={["seo_title"]}
                descriptionAcceptLabel="Apply to seller notes"
                descriptionAssistTitle="Improve seller notes"
                onAcceptTitle={() => undefined}
                onAcceptDescription={(next) => update({ sellerNotes: next })}
                aiPreviews={aiPreviews}
                onAiPreviewsChange={setAiPreviews}
              />
            </MarketingHubRoot>
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="space-y-4">
          <div>
            <Label htmlFor="salePrice">Price (EUR) *</Label>
            <Input
              id="salePrice"
              type="number"
              min="0"
              step="0.01"
              value={data.salePrice}
              onChange={(e) => update({ salePrice: e.target.value })}
              disabled={disabled}
            />
            <FieldError message={fieldErrors.salePrice} />
            <SellerFeeNotice />
            <SellerConnectBanner
              className="mt-3"
              listingPriceEur={Number(data.salePrice) || 0}
            />
          </div>
          <div>
            <Label htmlFor="originalPrice">
              Original price / discount (optional)
            </Label>
            <Input
              id="originalPrice"
              type="number"
              min="0"
              step="0.01"
              value={data.originalPrice}
              onChange={(e) => update({ originalPrice: e.target.value })}
              disabled={disabled}
              placeholder="Was price before discount"
            />
            <FieldError message={fieldErrors.originalPrice} />
            {pricingSummary?.discountPercent != null && (
              <p className="mt-1 text-xs text-green-700">
                {pricingSummary.badgeLabel} · Save{" "}
                {formatCurrency(pricingSummary.savingsAmount ?? 0, "EUR")}
              </p>
            )}
          </div>
          <ListingMarketingHub
            step="pricing"
            listingId={listingId}
            categoryId={data.categoryId || undefined}
            condition={data.condition || undefined}
            location={data.location}
            make={data.make || undefined}
            model={data.model || undefined}
            year={data.year || undefined}
            onApplySuggestedPrice={(price) => update({ salePrice: price })}
          />
          <div>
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
              Free hold for a verified buyer after you approve. They still pay
              via Buy now.
            </p>
          </div>
          <div>
            <IrelandCountyPlaceFields
              value={data.location}
              disabled={disabled}
              required
              onChange={(next) => {
                locationTouchedRef.current = true;
                update({ location: next.label });
              }}
            />
            <FieldError message={fieldErrors.location} />
          </div>
          <VehicleHybridSelect
            id="deliveryMode"
            label="Delivery options"
            value={deliveryDisplayValue()}
            options={VEHICLE_DELIVERY_PRESETS.map((p) => p.value)}
            formatOption={(value) =>
              VEHICLE_DELIVERY_PRESETS.find((p) => p.value === value)?.label ??
              value
            }
            onChange={handleDeliveryChange}
            disabled={disabled || catalogLoading}
            emptyLabel="Select delivery option"
            customPlaceholder="Describe delivery arrangement"
          />
          {(data.deliveryMode === "delivery" ||
            data.deliveryMode === "both") && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="feeDublin">
                  Delivery fee — within Dublin (optional)
                </Label>
                <Input
                  id="feeDublin"
                  type="number"
                  min="0"
                  step="0.01"
                  value={data.feeDublin}
                  onChange={(e) => update({ feeDublin: e.target.value })}
                  placeholder="Default from catalog"
                  disabled={disabled}
                />
              </div>
              <div>
                <Label htmlFor="feeIreland">
                  Delivery fee — within Ireland (optional)
                </Label>
                <Input
                  id="feeIreland"
                  type="number"
                  min="0"
                  step="0.01"
                  value={data.feeIreland}
                  onChange={(e) => update({ feeIreland: e.target.value })}
                  placeholder="Default from catalog"
                  disabled={disabled}
                />
              </div>
            </div>
          )}
          {listingId && isLiveListing && (
            <Button
              type="button"
              variant="outline"
              onClick={() => void openDeliveryPreviewModal()}
              disabled={disabled}
            >
              Preview delivery changes
            </Button>
          )}
        </div>
      )}

      {step === 5 && (
        <div className="space-y-4">
          <ExistingListingPhotos
            images={existingImages}
            sortable
            onReorder={onReorderExistingImages}
            onRemove={onRemoveExistingImage}
            removingId={removingExistingImageId}
            removeDisabled={disabled || reorderingImages}
            reordering={reorderingImages}
          />
          <ListingPhotoPicker
            id="vehicle-photos"
            disabled={disabled}
            atCapacity={uploadAtCapacity}
            helperText={`${listingPhotoSlotsHelperText({
              totalPhotoCount,
              remainingPhotoSlots,
              atCapacity: uploadAtCapacity,
            })} 16:9 crop on upload.`}
            notice={photosNotice}
            onFiles={addSelectedImages}
          />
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

      {step === 6 && (
        <div className="space-y-4 rounded-lg border border-[hsl(var(--dashboard-sidebar-border))] p-4 text-sm">
          <p
            className="rounded-lg bg-amber-50 px-4 py-3 text-amber-900"
            role="status"
          >
            {isLiveListing
              ? "Non-delivery changes will be saved. Use Price & delivery to preview delivery updates separately."
              : showReviewChoices
                ? "Save as draft keeps this listing private. Submit for review sends it to an admin. Buyers see it only after approval."
                : "Your listing will be saved as a draft. An administrator must approve it before it appears on the public marketplace."}
          </p>
          <VehicleReviewCover
            existingCover={existingImages[0]}
            pendingCoverFile={
              existingImages.length === 0 ? data.images[0] : undefined
            }
            title={previewTitle || "Vehicle listing"}
          />
          <h3 className="font-semibold">{previewTitle || "Vehicle listing"}</h3>
          <dl className="grid gap-2 sm:grid-cols-2">
            {(attrs.yearText || attrs.year != null) && (
              <>
                <dt className="text-[hsl(var(--dashboard-sidebar-muted))]">
                  Year
                </dt>
                <dd>{attrs.yearText ?? attrs.year}</dd>
              </>
            )}
            {attrs.make && (
              <>
                <dt className="text-[hsl(var(--dashboard-sidebar-muted))]">
                  Make
                </dt>
                <dd>{attrs.make}</dd>
              </>
            )}
            {attrs.model && (
              <>
                <dt className="text-[hsl(var(--dashboard-sidebar-muted))]">
                  Model
                </dt>
                <dd>{attrs.model}</dd>
              </>
            )}
            {attrs.registration && (
              <>
                <dt className="text-[hsl(var(--dashboard-sidebar-muted))]">
                  Registration
                </dt>
                <dd>
                  {attrs.registration}
                  <span className="mt-0.5 block text-xs text-[hsl(var(--dashboard-sidebar-muted))]">
                    Not shown on the public listing
                  </span>
                </dd>
              </>
            )}
            {attrs.trim && (
              <>
                <dt className="text-[hsl(var(--dashboard-sidebar-muted))]">
                  Trim
                </dt>
                <dd>{attrs.trim}</dd>
              </>
            )}
            {attrs.readyToDrive ? (
              <>
                <dt className="text-[hsl(var(--dashboard-sidebar-muted))]">
                  Ready to drive
                </dt>
                <dd>Yes</dd>
              </>
            ) : null}
            {attrs.suitableForTaxi ? (
              <>
                <dt className="text-[hsl(var(--dashboard-sidebar-muted))]">
                  Taxi use
                </dt>
                <dd>Suitable</dd>
              </>
            ) : null}
            {attrs.mileage != null && (
              <>
                <dt className="text-[hsl(var(--dashboard-sidebar-muted))]">
                  Mileage
                </dt>
                <dd>
                  {attrs.mileage.toLocaleString()} {attrs.mileageUnit ?? "km"}
                </dd>
              </>
            )}
            {attrs.fuelType && (
              <>
                <dt className="text-[hsl(var(--dashboard-sidebar-muted))]">
                  Fuel
                </dt>
                <dd>{attrs.fuelType}</dd>
              </>
            )}
            {attrs.transmission && (
              <>
                <dt className="text-[hsl(var(--dashboard-sidebar-muted))]">
                  Transmission
                </dt>
                <dd>{attrs.transmission}</dd>
              </>
            )}
          </dl>
          {data.salePrice && (
            <p className="text-lg font-bold">
              {formatCurrency(Number(data.salePrice), "EUR")}
            </p>
          )}
          {reviewDeliveryLabel && (
            <p className="text-[hsl(var(--dashboard-sidebar-muted))]">
              {reviewDeliveryLabel}
            </p>
          )}
          <p className="whitespace-pre-wrap text-sm text-[hsl(var(--dashboard-main-fg))]">
            <span className="font-medium">Description: </span>
            {(() => {
              const description = buildVehicleDescription(data, attrs);
              return description || "—";
            })()}
          </p>
        </div>
      )}

      {(step === 4 && !listingId) ||
      (Boolean(listingId) && step === 5 && savesProgress) ? (
        <p className="mt-6 text-sm text-[hsl(var(--dashboard-sidebar-muted))]">
          {step === 4 && !listingId
            ? "Next saves this draft to your account. You can leave and finish it from My listings. Photos are uploaded on the next step."
            : "Next uploads any new photos to your saved draft."}
        </p>
      ) : null}

      <div className="sticky bottom-0 z-20 -mx-4 mt-8 flex flex-col-reverse gap-3 border-t border-[hsl(var(--dashboard-sidebar-border))] bg-[hsl(var(--dashboard-main-bg))] px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_hsl(var(--dashboard-main-bg))] sm:-mx-6 sm:flex-row sm:justify-between sm:px-6">
        <Button
          type="button"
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
              onClick={() => setShowListingPreview(true)}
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
              type="button"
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

      <DeliveryPreviewModal
        open={showDeliveryPreview}
        preview={deliveryPreview}
        loading={deliverySubmitting}
        onClose={() => setShowDeliveryPreview(false)}
        onConfirm={() => void confirmDeliveryUpdate()}
      />

      <PricingPreviewModal
        open={showPricingPreview}
        preview={pricingPreview}
        draftCoverFile={
          existingImages[0] ? null : (data.images[0] ?? null)
        }
        loading={pricingSubmitting}
        onClose={() => setShowPricingPreview(false)}
        onConfirm={() => void confirmPricingSave()}
      />

      <ListingPreviewDialog
        open={showListingPreview}
        data={
          {
            title: previewTitle,
            description: buildVehicleDescription(data, attrs),
            salePrice: data.salePrice,
            originalPrice: data.originalPrice,
            condition: data.condition || "good",
            categoryId: data.categoryId,
            location: data.location,
            reserveWindowHours: data.reserveWindowHours,
            images: data.images,
            delivery: { selectedOptionIds: [], customFields: [] },
          } satisfies ListingFormData
        }
        categoryName="Vehicles"
        existingImages={existingImages}
        notice="This is how the title, price, description, and photos will read. Delivery choices are confirmed on the previous step."
        onClose={() => setShowListingPreview(false)}
      />
    </div>
  );
}

function VehicleReadinessFields({
  readyToDrive,
  suitableForTaxi,
  readyToDriveAllowed,
  disabled,
  onReadyToDriveChange,
  onSuitableForTaxiChange,
}: {
  readyToDrive: boolean;
  suitableForTaxi: boolean;
  readyToDriveAllowed: boolean;
  disabled?: boolean;
  onReadyToDriveChange: (checked: boolean) => void;
  onSuitableForTaxiChange: (checked: boolean) => void;
}) {
  return (
    <div className="space-y-3">
      <label
        className={cn(
          "flex min-h-11 items-start gap-3 rounded-lg border border-[hsl(var(--dashboard-sidebar-border))] px-3 py-3",
          readyToDriveAllowed
            ? "cursor-pointer"
            : "cursor-not-allowed opacity-70",
        )}
      >
        <input
          type="checkbox"
          className="mt-0.5 h-5 w-5 shrink-0 rounded border-[hsl(var(--dashboard-sidebar-border))]"
          checked={readyToDriveAllowed && readyToDrive}
          disabled={disabled || !readyToDriveAllowed}
          onChange={(e) => onReadyToDriveChange(e.target.checked)}
        />
        <span>
          <span className="block text-sm font-medium text-[hsl(var(--dashboard-main-fg))]">
            Ready to drive
          </span>
          <span className="mt-0.5 block text-xs text-[hsl(var(--dashboard-sidebar-muted))]">
            {readyToDriveAllowed
              ? "NCT and road tax are current, so the buyer only needs their own insurance."
              : "Add an NCT expiry and a road tax expiry that have not passed."}
          </span>
        </span>
      </label>
      <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border border-[hsl(var(--dashboard-sidebar-border))] px-3 py-3">
        <input
          type="checkbox"
          className="mt-0.5 h-5 w-5 shrink-0 rounded border-[hsl(var(--dashboard-sidebar-border))]"
          checked={suitableForTaxi}
          disabled={disabled}
          onChange={(e) => onSuitableForTaxiChange(e.target.checked)}
        />
        <span>
          <span className="block text-sm font-medium text-[hsl(var(--dashboard-main-fg))]">
            Suitable for taxi use
          </span>
          <span className="mt-0.5 block text-xs text-[hsl(var(--dashboard-sidebar-muted))]">
            Your statement that this car can be used as a taxi. It is not a taxi
            licence.
          </span>
        </span>
      </label>
    </div>
  );
}

function VehicleReviewCover({
  existingCover,
  pendingCoverFile,
  title,
}: {
  existingCover?: ListingImage;
  pendingCoverFile?: File;
  title: string;
}) {
  const [pendingUrl, setPendingUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!pendingCoverFile) {
      setPendingUrl(null);
      return;
    }
    const url = URL.createObjectURL(pendingCoverFile);
    setPendingUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [pendingCoverFile]);

  if (!existingCover && !pendingUrl) return null;

  return (
    <div className="overflow-hidden rounded-lg border border-[hsl(var(--dashboard-sidebar-border))]">
      {existingCover ? (
        <ListingMediaImage
          image={existingCover}
          variant="card"
          alt={title}
          rounded="none"
          className="aspect-video w-full"
        />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={pendingUrl!}
          alt={title}
          className="aspect-video w-full object-cover"
        />
      )}
      <p className="bg-[hsl(var(--dashboard-sidebar-active)/0.35)] px-3 py-1.5 text-xs font-medium text-[hsl(var(--dashboard-sidebar-muted))]">
        Cover photo
      </p>
    </div>
  );
}
