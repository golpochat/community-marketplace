"use client";

import Link from "next/link";
import { useState } from "react";

import type { ListingImage } from "@community-marketplace/types";
import { Button } from "@community-marketplace/ui";
import { Card } from "@community-marketplace/ui-dashboard";

import { ListingMarketingHub } from "@/components/seller/marketing-hub/listing-marketing-hub";

export interface ListingShareSuccessContext {
  listingId: string;
  listingStatus: string;
  title: string;
  description: string;
  categoryId?: string;
  categoryName?: string;
  condition?: string;
  location?: string;
  price?: string;
  images: ListingImage[];
  /** Vehicle listings hide SEO title task. */
  isVehicle?: boolean;
  message: string;
}

interface ListingShareSuccessPanelProps {
  context: ListingShareSuccessContext;
  submittingReview?: boolean;
  onSubmitForReview?: () => void | Promise<void>;
  onDone: () => void;
  onImagesChange?: (images: ListingImage[]) => void;
}

export function ListingShareSuccessPanel({
  context,
  submittingReview = false,
  onSubmitForReview,
  onDone,
  onImagesChange,
}: ListingShareSuccessPanelProps) {
  const [images, setImages] = useState(context.images);
  const isPendingReview = context.listingStatus === "pending_review";
  const canSubmit =
    Boolean(onSubmitForReview) &&
    context.listingStatus === "draft" &&
    images.length > 0;

  function handleImagesChange(next: ListingImage[]) {
    setImages(next);
    onImagesChange?.(next);
  }

  return (
    <div className="space-y-4">
      <Card className="space-y-3 p-5">
        <div>
          <p className="text-base font-semibold text-[hsl(var(--dashboard-main-fg))]">
            {isPendingReview ? "Submitted for review" : "Draft saved"}
          </p>
          <p className="mt-1 text-sm text-[hsl(var(--dashboard-sidebar-muted))]">
            {context.message}
          </p>
          <p className="mt-2 text-sm text-[hsl(var(--dashboard-main-fg))]">
            {isPendingReview
              ? "An admin will check your listing before it goes live. You can open captions and creatives below while you wait. Boost is available once it is live."
              : "This draft is on My listings. Submit it for review when the photos and details are ready. Boost is available once it is live."}
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <Button type="button" className="h-11 w-full sm:w-auto" onClick={onDone}>
            Back to My listings
          </Button>
          <Button type="button" variant="outline" className="h-11 w-full sm:w-auto" asChild>
            <Link href={`/account/listings/${context.listingId}/edit`}>
              Edit listing
            </Link>
          </Button>
          {canSubmit && (
            <Button
              type="button"
              variant="outline"
              className="h-11 w-full sm:w-auto"
              disabled={submittingReview}
              onClick={() => void onSubmitForReview?.()}
            >
              {submittingReview ? "Submitting…" : "Submit this draft for review"}
            </Button>
          )}
        </div>

        {!images.length && !isPendingReview && (
          <p className="text-sm text-[hsl(var(--dashboard-sidebar-muted))]">
            Add at least one photo from Edit listing before submitting for review.
          </p>
        )}
      </Card>

      <details className="rounded-xl border border-[hsl(var(--dashboard-sidebar-border))] bg-[hsl(var(--dashboard-topbar-bg))]">
        <summary className="cursor-pointer list-none px-5 py-4 text-sm font-medium text-[hsl(var(--dashboard-main-fg))] [&::-webkit-details-marker]:hidden">
          Prepare captions and creatives
        </summary>
        <div className="px-5 pb-5">
          <ListingMarketingHub
            step="share"
            listingId={context.listingId}
            listingStatus={context.listingStatus}
            title={context.title}
            description={context.description}
            categoryId={context.categoryId}
            categoryName={context.categoryName}
            condition={context.condition}
            location={context.location}
            price={context.price}
            images={images}
            hiddenTasks={context.isVehicle ? ["seo_title"] : undefined}
            onListingImagesChange={handleImagesChange}
          />
        </div>
      </details>
    </div>
  );
}
