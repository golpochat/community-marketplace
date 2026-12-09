'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';

import type {
  ListingDeliverySelection,
  ListingImage,
} from '@community-marketplace/types';

import {
  ListingCreateContext,
  pickDefaultListingStoreId,
} from '@/components/seller/listing-create-context';
import {
  ListingForm,
  type ListingFormData,
} from '@/components/seller/listing-form';
import {
  VehicleListingForm,
  type VehicleFormData,
} from '@/components/seller/vehicle-listing-form';
import { useSellerStoreData } from '@/hooks/use-seller-store-data';
import { peekCreateListingDraft } from '@/lib/listing-form-draft';
import type { ListingWizardSubmitIntent, ListingProgressSaveResult } from '@/lib/listing-wizard-submit';
import { SELLER_ROUTES } from '@/lib/seller-routes';
import { isVehicleCategory } from '@/lib/vehicle-catalog';
import {
  listingFormStepIndex,
  vehicleListingFormStepIndex,
} from '@/lib/wizard-deep-links';

import type { SellerCategoryOption } from '@/components/seller/listing-create-context';

export type { SellerCategoryOption, ListingWizardSubmitIntent };

interface ListingFormRouterProps {
  categories: SellerCategoryOption[];
  initialCategoryId?: string;
  genericInitialData?: Partial<ListingFormData>;
  vehicleInitialData?: Partial<VehicleFormData>;
  /** Prefer listing's store on edit; create flow falls back to primary. */
  initialStoreId?: string;
  initialDeliverySelections?: ListingDeliverySelection[];
  existingImages?: ListingImage[];
  listingId?: string;
  listingStatus?: string;
  deliveryReviewStatus?: 'none' | 'pending-review' | 'rejected';
  priceReviewStatus?: 'none' | 'pending-review' | 'rejected';
  titleReviewStatus?: 'none' | 'pending-review' | 'rejected';
  titleAmendRequired?: boolean;
  liveTitle?: string;
  deliveryReviewNotes?: string;
  priceReviewNotes?: string;
  titleReviewNotes?: string;
  submitLabel?: string;
  disabled?: boolean;
  onGenericSubmit?: (
    data: ListingFormData,
    intent: ListingWizardSubmitIntent,
  ) => void;
  onVehicleSubmit?: (
    data: VehicleFormData,
    intent: ListingWizardSubmitIntent,
  ) => void;
  onGenericSaveProgress?: (
    data: ListingFormData,
    completedStep: number,
  ) => Promise<ListingProgressSaveResult | void>;
  onVehicleSaveProgress?: (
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
  /** Notification deep-link step slug (`details` | `photos` | …). */
  stepSlug?: string;
}

export function ListingFormRouter({
  categories,
  initialCategoryId,
  genericInitialData,
  vehicleInitialData,
  initialStoreId,
  initialDeliverySelections = [],
  existingImages = [],
  listingId,
  listingStatus,
  deliveryReviewStatus,
  priceReviewStatus,
  titleReviewStatus,
  titleAmendRequired,
  liveTitle,
  deliveryReviewNotes,
  priceReviewNotes,
  titleReviewNotes,
  submitLabel,
  disabled,
  onGenericSubmit,
  onVehicleSubmit,
  onGenericSaveProgress,
  onVehicleSaveProgress,
  onDeliveryUpdated,
  onPricingUpdated,
  onRemoveExistingImage,
  onReorderExistingImages,
  onListingImagesChange,
  onBoostListing,
  removingExistingImageId,
  reorderingImages,
  stepSlug,
}: ListingFormRouterProps) {
  const router = useRouter();
  const { stores, loading: storesLoading } = useSellerStoreData();
  const preferredStoreId =
    initialStoreId ||
    genericInitialData?.storeId ||
    vehicleInitialData?.storeId ||
    '';
  const isCreateFlow = !listingId;
  const createDraftPeekRef = useRef(
    isCreateFlow ? peekCreateListingDraft() : null,
  );
  const createDraftPeek = createDraftPeekRef.current;

  const [storeId, setStoreId] = useState(
    () =>
      (isCreateFlow && createDraftPeek?.storeId) ||
      preferredStoreId ||
      pickDefaultListingStoreId(stores),
  );

  const defaultCategoryId =
    initialCategoryId ??
    genericInitialData?.categoryId ??
    vehicleInitialData?.categoryId ??
    (isCreateFlow ? createDraftPeek?.categoryId : undefined) ??
    categories[0]?.id ??
    '';

  const [categoryId, setCategoryId] = useState(defaultCategoryId);
  const createDraftCategoryAppliedRef = useRef(false);

  useEffect(() => {
    setStoreId((current) => {
      if (current && stores.some((store) => store.id === current)) {
        return current;
      }
      const draftStoreId = isCreateFlow ? createDraftPeek?.storeId : undefined;
      if (draftStoreId && stores.some((store) => store.id === draftStoreId)) {
        return draftStoreId;
      }
      if (preferredStoreId && stores.some((store) => store.id === preferredStoreId)) {
        return preferredStoreId;
      }
      return pickDefaultListingStoreId(stores);
    });
  }, [stores, preferredStoreId, isCreateFlow, createDraftPeek?.storeId]);

  useEffect(() => {
    if (
      isCreateFlow &&
      !createDraftCategoryAppliedRef.current &&
      createDraftPeek?.categoryId &&
      categories.some((category) => category.id === createDraftPeek.categoryId)
    ) {
      createDraftCategoryAppliedRef.current = true;
      setCategoryId(createDraftPeek.categoryId);
      return;
    }
    if (categoryId && categories.some((category) => category.id === categoryId)) {
      return;
    }
    const nonVehicleCategory = categories.find((category) => !isVehicleCategory(category));
    const fallback =
      initialCategoryId ??
      genericInitialData?.categoryId ??
      vehicleInitialData?.categoryId ??
      (isCreateFlow ? nonVehicleCategory?.id : undefined) ??
      categories[0]?.id ??
      '';
    if (fallback) setCategoryId(fallback);
  }, [
    categories,
    categoryId,
    isCreateFlow,
    createDraftPeek?.categoryId,
    initialCategoryId,
    genericInitialData?.categoryId,
    vehicleInitialData?.categoryId,
  ]);

  useEffect(() => {
    if (!storesLoading && isCreateFlow && stores.length === 0) {
      router.replace(SELLER_ROUTES.storefront);
    }
  }, [storesLoading, isCreateFlow, stores.length, router]);

  const selectedCategory = useMemo(
    () => categories.find((category) => category.id === categoryId),
    [categories, categoryId],
  );

  const isVehicle = selectedCategory ? isVehicleCategory(selectedCategory) : false;
  const initialStep = isVehicle
    ? vehicleListingFormStepIndex(stepSlug) ?? undefined
    : listingFormStepIndex(stepSlug) ?? undefined;

  const resolvedStoreId =
    storeId ||
    (preferredStoreId && stores.some((store) => store.id === preferredStoreId)
      ? preferredStoreId
      : '') ||
    pickDefaultListingStoreId(stores) ||
    '';

  const selectedStore = stores.find((store) => store.id === resolvedStoreId);
  const defaultStoreLocation = selectedStore?.location;

  const formDisabled = disabled || storesLoading || stores.length === 0;

  function withStoreId<T extends { storeId?: string }>(data: T): T {
    return resolvedStoreId ? { ...data, storeId: resolvedStoreId } : data;
  }

  if (storesLoading) {
    return (
      <p className="text-sm text-muted-foreground" role="status">
        Loading storefront…
      </p>
    );
  }

  if (isCreateFlow && stores.length === 0) {
    return (
      <div className="space-y-3 rounded-xl border border-border bg-card p-5">
        <p className="text-sm text-foreground">
          Set up your{' '}
          <Link href={SELLER_ROUTES.storefront} className="font-medium text-primary underline">
            storefront
          </Link>{' '}
          before creating listings.
        </p>
        <p className="text-sm text-muted-foreground">Redirecting to storefront setup…</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <ListingCreateContext
        stores={stores}
        storesLoading={storesLoading}
        storeId={resolvedStoreId}
        onStoreIdChange={setStoreId}
        categories={categories}
        categoryId={categoryId}
        onCategoryIdChange={setCategoryId}
        isVehicle={isVehicle}
        disabled={formDisabled}
      />

      {isVehicle ? (
        <VehicleListingForm
          categoryId={categoryId}
          initialData={{ ...vehicleInitialData, storeId: resolvedStoreId }}
          defaultStoreLocation={isCreateFlow ? defaultStoreLocation : undefined}
          initialDeliverySelections={initialDeliverySelections}
          existingImages={existingImages}
          listingId={listingId}
          listingStatus={listingStatus}
          deliveryReviewStatus={deliveryReviewStatus}
          priceReviewStatus={priceReviewStatus}
          titleReviewStatus={titleReviewStatus}
          titleAmendRequired={titleAmendRequired}
          liveTitle={liveTitle}
          deliveryReviewNotes={deliveryReviewNotes}
          priceReviewNotes={priceReviewNotes}
          titleReviewNotes={titleReviewNotes}
          submitLabel={submitLabel}
          disabled={formDisabled}
          onSubmit={(data, intent) =>
            onVehicleSubmit?.(withStoreId(data), intent)
          }
          onSaveProgress={
            onVehicleSaveProgress
              ? (data, completedStep) =>
                  onVehicleSaveProgress(withStoreId(data), completedStep)
              : undefined
          }
          onDeliveryUpdated={onDeliveryUpdated}
          onPricingUpdated={onPricingUpdated}
          onRemoveExistingImage={onRemoveExistingImage}
          onReorderExistingImages={onReorderExistingImages}
          onListingImagesChange={onListingImagesChange}
          onBoostListing={onBoostListing}
          removingExistingImageId={removingExistingImageId}
          reorderingImages={reorderingImages}
          initialStep={initialStep}
        />
      ) : (
        <ListingForm
          categories={categories}
          initialData={{
            ...genericInitialData,
            categoryId,
            storeId: resolvedStoreId,
          }}
          defaultStoreLocation={isCreateFlow ? defaultStoreLocation : undefined}
          initialDeliverySelections={initialDeliverySelections}
          existingImages={existingImages}
          listingId={listingId}
          listingStatus={listingStatus}
          deliveryReviewStatus={deliveryReviewStatus}
          priceReviewStatus={priceReviewStatus}
          titleReviewStatus={titleReviewStatus}
          titleAmendRequired={titleAmendRequired}
          liveTitle={liveTitle}
          deliveryReviewNotes={deliveryReviewNotes}
          priceReviewNotes={priceReviewNotes}
          titleReviewNotes={titleReviewNotes}
          submitLabel={submitLabel}
          disabled={formDisabled}
          onSubmit={(data, intent) =>
            onGenericSubmit?.(withStoreId(data), intent)
          }
          onSaveProgress={
            onGenericSaveProgress
              ? (data, completedStep) =>
                  onGenericSaveProgress(withStoreId(data), completedStep)
              : undefined
          }
          onDeliveryUpdated={onDeliveryUpdated}
          onPricingUpdated={onPricingUpdated}
          onRemoveExistingImage={onRemoveExistingImage}
          onReorderExistingImages={onReorderExistingImages}
          onListingImagesChange={onListingImagesChange}
          onBoostListing={onBoostListing}
          removingExistingImageId={removingExistingImageId}
          reorderingImages={reorderingImages}
          initialStep={initialStep}
        />
      )}
    </div>
  );
}
