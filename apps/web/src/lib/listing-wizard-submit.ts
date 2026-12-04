/** Final Review-step outcome for create / draft edit wizards. */
export type ListingWizardSubmitIntent = 'save_draft' | 'submit_for_review';

/** Dual CTAs on Review: create flow, or editing a draft/rejected listing. */
export function listingAllowsReviewSubmitChoices(
  isCreateFlow: boolean,
  listingStatus?: string | null,
): boolean {
  if (isCreateFlow) return true;
  return listingStatus === 'draft' || listingStatus === 'rejected';
}
