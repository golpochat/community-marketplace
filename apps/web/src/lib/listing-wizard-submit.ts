import type { ListingImage } from '@community-marketplace/types';

/** Final Review-step outcome for create / draft edit wizards. */
export type ListingWizardSubmitIntent = 'save_draft' | 'submit_for_review';

/** Result of saving a wizard step before the final Review action. */
export interface ListingProgressSaveResult {
  uploadedImages?: ListingImage[];
  /** The create flow moved to the saved draft. The wizard should stay put. */
  leftPage?: boolean;
}

/** Dual CTAs on Review: create flow, or editing a draft/rejected listing. */
export function listingAllowsReviewSubmitChoices(
  isCreateFlow: boolean,
  listingStatus?: string | null,
): boolean {
  if (isCreateFlow) return true;
  return listingStatus === 'draft' || listingStatus === 'rejected';
}
