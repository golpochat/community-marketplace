import type { PaymentMethod } from './payment';
import type { KeywordFiltersConfig } from './keyword-filters';
import type { ListingPackageType } from './listing';

export type WalletTransactionType =
  | 'cashback_earned'
  | 'expired'
  | 'ai_generation'
  | 'credit_topup'
  | 'spent';


export type CashbackGrantStatus = 'pending' | 'earned' | 'cancelled';

export type PlatformPurchaseType =
  | 'listing_boost'
  | 'featured_slot'
  | 'fast_track_verification'
  | 'store_slot_2'
  | 'store_slot_3'
  | 'store_bundle_3'
  | 'buyer_statement'
  | 'seller_growth_pack'
  | 'ai_credit_2'
  | 'ai_credit_5'
  | 'ai_credit_10'
  | 'featured_store'
  | 'early_cashback_unlock'
  | 'priority_message';

export type PlatformPurchaseStatus = 'pending' | 'succeeded' | 'failed' | 'refunded';

export type CouponDiscountType = 'percent' | 'fixed';

export const PLATFORM_PURCHASE_TYPES = [
  'listing_boost',
  'featured_slot',
  'fast_track_verification',
  'store_slot_2',
  'store_slot_3',
  'store_bundle_3',
  'buyer_statement',
  'seller_growth_pack',
  'ai_credit_2',
  'ai_credit_5',
  'ai_credit_10',
  'featured_store',
  'early_cashback_unlock',
  'priority_message',
] as const satisfies readonly PlatformPurchaseType[];

export interface PlatformCoupon {
  id: string;
  code: string;
  discountType: CouponDiscountType;
  discountValue: number;
  /** Empty = all platform-purchase SKUs. */
  allowedPurchaseTypes: PlatformPurchaseType[];
  maxRedemptions?: number;
  maxPerUser: number;
  startsAt?: string;
  endsAt?: string;
  active: boolean;
  redemptionCount: number;
  createdById: string;
  createdAt: string;
  updatedAt: string;
}

export interface CouponQuote {
  couponId: string;
  code: string;
  discountType: CouponDiscountType;
  discountValue: number;
  baseAmount: number;
  finalAmount: number;
  amountSaved: number;
}

export type BoostPackageType = Extract<ListingPackageType, 'PAID_7D' | 'PAID_30D'>;

/** Attribution for boost checkout (hub conversion tracking). */
export type BoostPurchaseSource =
  | 'marketing_hub'
  | 'listings_table'
  | 'listing_edit';

/** Admin Marketing Hub → boost conversion analytics. */
export type MarketingHubBoostSourceBucket = BoostPurchaseSource | 'unknown';

export interface MarketingHubBoostSourceStats {
  source: MarketingHubBoostSourceBucket;
  count: number;
  revenueEur: number;
  withGrowthPackDiscount: number;
}

export interface MarketingHubAnalyticsResponse {
  dateFrom: string;
  dateTo: string;
  currency: string;
  generations: {
    count: number;
    uniqueSellers: number;
    uniqueListings: number;
    creditUnits: number;
    amountEur: number;
  };
  boostsBySource: MarketingHubBoostSourceStats[];
  boostsTotal: {
    count: number;
    revenueEur: number;
  };
  growthPacks: {
    count: number;
    revenueEur: number;
    discountConsumed: number;
    discountUnused: number;
  };
  /** Succeeded marketing_hub boosts ÷ generation count; null when no generations. */
  hubBoostsPerGeneration: number | null;
}

export type FeaturedPlacement = 'homepage' | 'category';

export interface PlatformSkuConfig {
  amount: number;
  enabled: boolean;
}

export interface SellerGrowthPackSkuConfig extends PlatformSkuConfig {
  /** SellNearby Credit granted on purchase (EUR). */
  walletCreditEur: number;
  /** One-time % off a marketing-hub boost after purchase. */
  boostDiscountPercent: number;
}

/** Face-value SellNearby Credit top-up for AI Marketing Hub overage. */
export interface AiCreditPackSkuConfig extends PlatformSkuConfig {
  walletCreditEur: number;
}

/** Shop Shelf free-live caps and Keep Live earn-back (admin-configurable). */
export interface ShopShelfConfig {
  /** Free live listings on the seller's primary store. */
  primaryFreeLive: number;
  /** Free live listings on each extra storefront. */
  extraStoreFreeLive: number;
  /** Extra days of free shelf after a card sale on that listing. */
  earnBackExtraDays: number;
  /**
   * When false, caps are stored for UI/copy only (soft pilot).
   * Hard pause-over-cap enforcement is a later switch.
   */
  enforceHardCap: boolean;
}

export interface PlatformPricingConfig {
  currency: string;
  skus: {
    boost_7d: PlatformSkuConfig;
    boost_30d: PlatformSkuConfig;
    featured_homepage?: PlatformSkuConfig;
    featured_category?: PlatformSkuConfig;
    fast_track_verification?: PlatformSkuConfig;
    store_slot_2?: PlatformSkuConfig;
    store_slot_3?: PlatformSkuConfig;
    store_bundle_3?: PlatformSkuConfig;
    buyer_statement?: PlatformSkuConfig;
    priority_message?: PlatformSkuConfig;
    early_cashback_unlock?: PlatformSkuConfig;
    seller_growth_pack?: SellerGrowthPackSkuConfig;
    ai_credit_2?: AiCreditPackSkuConfig;
    ai_credit_5?: AiCreditPackSkuConfig;
    ai_credit_10?: AiCreditPackSkuConfig;
    featured_store_homepage?: PlatformSkuConfig;
    /** Extend live window without boost ranking (Shop Shelf over-cap / renew). */
    keep_live_7d?: PlatformSkuConfig;
    keep_live_30d?: PlatformSkuConfig;
  };
  promos?: {
    first_boost_discount_percent?: number;
  };
  featured?: {
    homepage_slots_per_day?: number;
    category_slots_per_day?: number;
    store_homepage_slots_per_day?: number;
  };
  /** AI Marketing Hub allowance (verified sellers). */
  aiMarketing?: {
    freeUnitsMonthly: number;
  };
  /** Free live listing caps per storefront + Keep Live earn-back. */
  shopShelf?: ShopShelfConfig;
}

export interface MonetizationSettings {
  id: string;
  defaultPlatformFeePercent: number;
  verifiedSellerFeePercent: number;
  cashbackPercent: number;
  coolingDays: number;
  maxCashbackPerOrder: number;
  maxCashbackPerMonth: number;
  cashbackEnabled: boolean;
  cashbackMinOrderAmount: number;
  allowedCashbackMethods: PaymentMethod[];
  pricing: PlatformPricingConfig;
  /** Haram / prohibited keyword filter config (Phase A+). */
  keywordFilters: KeywordFiltersConfig;
  boostsEnabled: boolean;
  featuredEnabled: boolean;
  displayAdsEnabled: boolean;
  /** Admin publish flag for AI Marketing Hub (sellers). */
  aiMarketingEnabled: boolean;
  /**
   * Monthly free AI credit units for verified sellers.
   * Sourced from pricing.aiMarketing.freeUnitsMonthly (default 10).
   */
  aiMarketingFreeUnitsMonthly: number;
  createdAt: string;
  updatedAt: string;
}

export interface PlatformPurchase {
  id: string;
  userId: string;
  type: PlatformPurchaseType;
  status: PlatformPurchaseStatus;
  amount: number;
  currency: string;
  listingId?: string;
  packageType?: BoostPackageType;
  featuredPlacement?: FeaturedPlacement;
  categoryId?: string;
  providerPaymentId?: string;
  fulfilledAt?: string;
  receiptNumber?: string;
  invoiceAvailable?: boolean;
  createdAt: string;
  updatedAt: string;
  /** Present on admin purchase lists. */
  userEmail?: string;
}

export interface BoostIntentResponse {
  purchase: PlatformPurchase;
  /** Null when credits cover the full price (no Stripe step). */
  clientSecret: string | null;
  creditsApplied?: number;
  amountDue?: number;
}

export interface FeaturedIntentResponse {
  purchase: PlatformPurchase;
  /** Null when a coupon covers the full price (no Stripe step). */
  clientSecret: string | null;
  amountDue?: number;
}

export interface FastTrackIntentResponse {
  purchase: PlatformPurchase;
  /** Null when credits cover the full price (no Stripe step). */
  clientSecret: string | null;
  creditsApplied?: number;
  amountDue?: number;
}

export interface EarlyCashbackUnlockIntentResponse {
  purchase: PlatformPurchase;
  clientSecret: string | null;
  creditsApplied?: number;
  amountDue?: number;
  grantId: string;
}

export interface PriorityMessageConfigResponse {
  enabled: boolean;
  amount: number;
  currency: string;
  /** Hours the Priority tag / inbox pin remains active after send. */
  durationHours: number;
}

export interface PriorityMessageIntentResponse {
  purchase: PlatformPurchase;
  clientSecret: string | null;
  creditsApplied?: number;
  amountDue?: number;
  threadId: string;
}

export interface StoreSlotIntentResponse {
  purchase: PlatformPurchase;
  clientSecret: string | null;
  /** Present when fulfilled without a card charge (coupon / free). */
  amountDue?: number;
}

export interface BuyerStatementIntentResponse {
  purchase: PlatformPurchase;
  clientSecret: string;
}

export interface BuyerStatementStatusResponse {
  year: number;
  month: number;
  periodLabel: string;
  unlocked: boolean;
  /** False when the SKU is off or the month has no succeeded listing purchases. */
  available: boolean;
  unavailableReason?: string;
  purchaseCount: number;
  price: number;
  currency: string;
  pendingPurchase?: {
    id: string;
    amount: number;
    currency: string;
  };
}

export interface StoreSlotCatalogOption {
  sku: 'store_slot_2' | 'store_slot_3' | 'store_bundle_3';
  label: string;
  price: number;
  slotsGranted: number;
  eligible: boolean;
  reason?: string;
}

export interface StoreSlotCatalogResponse {
  currency: string;
  storeSlotLimit: number;
  storeCount: number;
  options: StoreSlotCatalogOption[];
}

export interface BoostCatalogOption {
  productId?: string;
  packageType: BoostPackageType;
  label: string;
  price: number;
  durationDays: number;
  eligible: boolean;
  reason?: string;
}

export interface BoostCatalogListing {
  id: string;
  status: string;
  boostedUntil?: string;
  isBoosted: boolean;
}

export interface BoostCatalogResponse {
  boostsEnabled: boolean;
  currency: string;
  options: BoostCatalogOption[];
  listing?: BoostCatalogListing;
  /** Present when seller has an unused Growth Pack hub-boost discount. */
  growthPackBoostDiscountPercent?: number;
  firstBoostDiscountPercent?: number;
}

export interface GrowthPackCatalogOption {
  amount: number;
  walletCreditEur: number;
  boostDiscountPercent: number;
  enabled: boolean;
  eligible: boolean;
  reason?: string;
}

export interface GrowthPackCatalogResponse {
  currency: string;
  option: GrowthPackCatalogOption;
}

export interface GrowthPackIntentResponse {
  purchase: PlatformPurchase;
  /** Null when a coupon covers the full price (no Stripe step). */
  clientSecret: string | null;
  amountDue?: number;
}

export type AiCreditPackSku = 'ai_credit_2' | 'ai_credit_5' | 'ai_credit_10';

export interface AiCreditPackCatalogOption {
  sku: AiCreditPackSku;
  label: string;
  amount: number;
  walletCreditEur: number;
  approxUnits: number;
  enabled: boolean;
  eligible: boolean;
  reason?: string;
}

export interface AiCreditPackCatalogResponse {
  currency: string;
  options: AiCreditPackCatalogOption[];
}

export interface AiCreditPackIntentResponse {
  purchase: PlatformPurchase;
  /** Null when a coupon covers the full price (no Stripe step). */
  clientSecret: string | null;
  amountDue?: number;
}

export interface FeaturedStoreCatalogOption {
  amount: number;
  durationHours: number;
  slotsPerDay: number;
  slotsUsed: number;
  slotsRemaining: number;
  enabled: boolean;
  eligible: boolean;
  reason?: string;
}

export interface FeaturedStoreCatalogResponse {
  featuredEnabled: boolean;
  currency: string;
  option: FeaturedStoreCatalogOption;
  store: {
    id: string;
    name: string;
    slug: string;
    isFeatured: boolean;
    featuredUntil?: string;
  };
}

export interface FeaturedStoreIntentResponse {
  purchase: PlatformPurchase;
  /** Null when a coupon covers the full price (no Stripe step). */
  clientSecret: string | null;
  amountDue?: number;
}

export interface FeaturedStoreSummary {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string;
  bannerUrl?: string;
  location?: string;
  featuredUntil?: string;
}

export interface FeaturedCatalogOption {
  productId?: string;
  placement: FeaturedPlacement;
  label: string;
  price: number;
  durationHours: number;
  slotsPerDay: number;
  slotsUsed: number;
  slotsRemaining: number;
  eligible: boolean;
  reason?: string;
}

export interface FeaturedCatalogListing {
  id: string;
  status: string;
  categoryId: string;
  isFeatured: boolean;
  featuredUntil?: string;
  featuredPlacement?: FeaturedPlacement;
}

export interface FeaturedCatalogResponse {
  featuredEnabled: boolean;
  currency: string;
  options: FeaturedCatalogOption[];
  listing?: FeaturedCatalogListing;
}

export interface FastTrackStatusResponse {
  enabled: boolean;
  currency: string;
  price: number;
  eligible: boolean;
  reason?: string;
  hasPriority: boolean;
  /** When priority is active and submitted — ISO SLA target. */
  priorityReviewDueAt?: string;
  /** Complimentary priority re-queue after a rejected paid case. */
  hasPriorityRequeue?: boolean;
  pendingPurchase?: PlatformPurchase;
  nextEligibleAt?: string;
}

export interface SellerPlatformFeeInfo {
  /** Ongoing rate after any first-card waiver (override / verified / default). */
  effectiveFeePercent: number;
  isCustomOverride: boolean;
  defaultFeePercent: number;
  verifiedSellerFeePercent?: number;
  isVerifiedRate?: boolean;
  /**
   * When true, the next card checkout charges 0% platform fee once.
   * Cleared after the seller’s first completed card payment.
   */
  firstCardFeeWaivedEligible?: boolean;
}

export interface WalletTransaction {
  id: string;
  userId: string;
  type: WalletTransactionType;
  amount: number;
  sourcePaymentId?: string;
  expiresAt?: string;
  creditSourceId?: string;
  createdAt: string;
}

export interface CashbackGrant {
  id: string;
  userId: string;
  paymentId: string;
  amount: number;
  status: CashbackGrantStatus;
  unlockAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface PendingCashbackUnlock {
  grantId: string;
  paymentId: string;
  amount: number;
  unlockAt: string;
}

export interface BuyerWalletSummary {
  balance: number;
  pendingUnlocks: PendingCashbackUnlock[];
  recentTransactions: WalletTransaction[];
  cashbackPercent: number;
  coolingDays: number;
  cashbackEnabled: boolean;
  /** Early unlock SKU for pending cashback (when enabled). */
  earlyUnlock?: {
    enabled: boolean;
    price: number;
    currency: string;
  };
}

export interface CashbackEstimate {
  eligible: boolean;
  amount: number;
  unlockAt: string;
  cashbackPercent: number;
  reason?: string;
}

export const BOOST_PACKAGE_TYPES = ['PAID_7D', 'PAID_30D'] as const;

export const FEATURED_PLACEMENTS = ['homepage', 'category'] as const;

export function isBoostPackageType(value: string): value is BoostPackageType {
  return value === 'PAID_7D' || value === 'PAID_30D';
}

export function isFeaturedPlacement(value: string): value is FeaturedPlacement {
  return value === 'homepage' || value === 'category';
}

export type MonetizationProductType = 'listing_boost' | 'featured_slot';
export type MonetizationProductStatus = 'draft' | 'published' | 'archived';

export interface MonetizationProduct {
  id: string;
  code: string;
  name: string;
  description?: string;
  type: MonetizationProductType;
  status: MonetizationProductStatus;
  price: number;
  currency: string;
  durationDays?: number;
  durationHours?: number;
  placement?: string;
  packageType?: BoostPackageType;
  slotsPerDay?: number;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export type BuyerCashbackRuleScope = 'platform_default' | 'buyer';

export interface BuyerCashbackRule {
  id: string;
  name: string;
  scope: BuyerCashbackRuleScope;
  buyerId?: string;
  buyer?: { id: string; displayName?: string; email: string };
  percent: number;
  enabled: boolean;
  priority: number;
  startsAt?: string;
  endsAt?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BuyerCashbackOverrideEntry {
  userId: string;
  displayName?: string;
  email: string;
  customCashbackPercent: number;
  defaultCashbackPercent: number;
}

export interface BuyerMonetizationSearchResult {
  id: string;
  displayName?: string;
  email: string;
  customCashbackPercent?: number;
  effectiveCashbackPercent: number;
}

export interface SellerFeeOverrideEntry {
  userId: string;
  displayName?: string;
  email: string;
  sellerStatus: string;
  customPlatformFeePercent: number;
  defaultPlatformFeePercent: number;
  verifiedSellerFeePercent: number;
}

export interface SellerAiFreeUnitsOverrideEntry {
  userId: string;
  displayName?: string;
  email: string;
  sellerStatus: string;
  customAiMarketingFreeUnitsMonthly: number;
  platformFreeUnitsMonthly: number;
}

export interface SellerMonetizationSearchResult {
  id: string;
  displayName?: string;
  email: string;
  sellerStatus: string;
  customPlatformFeePercent?: number;
  effectiveFeePercent: number;
  customAiMarketingFreeUnitsMonthly?: number;
  effectiveAiFreeUnitsMonthly: number;
  listingCount: number;
}
