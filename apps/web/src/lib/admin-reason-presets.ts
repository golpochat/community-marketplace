import { LISTING_MODERATION_REASON_OTHER } from '@/lib/listing-moderation-reasons';

export { LISTING_MODERATION_REASON_OTHER };

/** Admin reject of a buyer listing-GMV refund request. */
export const REFUND_REJECT_REASON_PRESETS = [
  'Item received as described',
  'Buyer changed mind after delivery',
  'Insufficient evidence',
  'Duplicate request',
  'Cash / meetup deal — out of scope',
  'Already refunded or charged back',
  LISTING_MODERATION_REASON_OTHER,
] as const;

/** Admin refund of a platform SKU purchase (boost, slots, etc.). */
export const SKU_REFUND_REASON_PRESETS = [
  'Accidental purchase',
  'Service not delivered',
  'Billing error / duplicate charge',
  'Goodwill / support exception',
  'Test / pilot cleanup',
  LISTING_MODERATION_REASON_OTHER,
] as const;

/** Moderation queue warn / remove / suspend notes. */
export const MODERATION_ACTION_REASON_PRESETS = [
  'Policy violation',
  'Harassment or abusive behaviour',
  'Spam or scam concern',
  'Prohibited item',
  'Repeated offences',
  LISTING_MODERATION_REASON_OTHER,
] as const;

/** Mark listing for investigation. */
export const INVESTIGATION_REASON_PRESETS = [
  'Possible scam or fraud',
  'Prohibited item suspicion',
  'Misleading listing',
  'Buyer complaint follow-up',
  'Duplicate or stolen content',
  LISTING_MODERATION_REASON_OTHER,
] as const;
