/** Rolling mark-sold mix from listing audit `closeChannel` (no schema column). */
export interface SaleCloseChannelKpi {
  windowDays: number;
  soldCount: number;
  cardCount: number;
  cardListedGmv: number;
  leakedCount: number;
  leakedListedGmv: number;
  unknownCount: number;
  /** leaked / (card + leaked); 0 when none are classified */
  leakRate: number;
}

/** Thin ops usage snapshot for admin dashboards (not precise billing). */
export interface PlatformUsageSnapshot {
  emailNotifications7d: number;
  emailNotifications30d: number;
  outreachSent7d: number;
  outreachSent30d: number;
  storageConfigured: boolean;
  storageTotalBytes: number;
  storageTotalObjects: number;
  storageByPrefix: Array<{
    prefix: string;
    bytes: number;
    objects: number;
  }>;
}

export interface AdminDashboardStats {
  totalUsers: number;
  totalSellers: number;
  totalBuyers: number;
  activeListings: number;
  totalPayments: number;
  pendingVerifications: number;
  pendingFastTrackVerifications: number;
  overdueFastTrackVerifications: number;
  pendingReports: number;
  activeBans: number;
  revenue: number;
  saleCloseKpi: SaleCloseChannelKpi;
  usage: PlatformUsageSnapshot;
  platformHealth: {
    database: "healthy" | "degraded" | "down";
    search: "healthy" | "degraded" | "down";
    payments: "healthy" | "degraded" | "down";
  };
  generatedAt: string;
}

/** Pending queue totals keyed by admin sidebar nav item ids. */
export interface AdminQueueCounts {
  'sv-pending': number;
  'listings-moderation': number;
  'listings-title-reviews': number;
  'listings-price-reviews': number;
  'listings-delivery-reviews': number;
  'trust-reports': number;
  'trust-message-reports': number;
  'trust-disputes': number;
  /** Pending refunds; shown on Finance → Payments. */
  'finance-payments': number;
  generatedAt: string;
}

export interface SuperAdminGovernanceMetrics {
  activeAdminCount: number;
  pendingInvitations: number;
  openDisputes: number;
  openFraudSignals: number;
  pendingListingReviews: number;
  pendingSellerVerifications: number;
}

export interface SuperAdminPlatformFlags {
  maintenanceMode: boolean;
  securityMfaRequired: boolean;
}

export interface SuperAdminActivityEvent {
  id: string;
  source: 'user' | 'moderation';
  eventType: string;
  /** Human-readable event title for operators. */
  eventLabel: string;
  createdAt: string;
  actorId?: string;
  actorLabel?: string;
  targetUserId?: string;
  targetLabel?: string;
  reportId?: string;
  userId?: string;
  subjectLabel?: string;
  /** Human-readable detail line for the audit table. */
  detail: string;
  metadata?: Record<string, unknown>;
}

export interface SuperAdminPlatformOverview extends AdminDashboardStats {
  roles: number;
  permissions: number;
  governance: SuperAdminGovernanceMetrics;
  platformFlags: SuperAdminPlatformFlags;
  recentActivity: SuperAdminActivityEvent[];
}

export interface PlatformSettings {
  maintenanceMode: boolean;
  platformNameOverrideEnabled: boolean;
  platformName: string | null;
  supportEmailOverrideEnabled: boolean;
  supportEmail: string | null;
  defaultCurrencyOverrideEnabled: boolean;
  defaultCurrency: string | null;
  emailNotificationsEnabled: boolean;
  pushNotificationsEnabled: boolean;
  securityMfaRequired: boolean;
}

export type {
  PlatformGovernanceSettings,
  PlatformGovernanceEnvDefaults,
  PlatformGovernanceEffective,
  PlatformGovernanceStatus,
  PlatformPaymentsStatus,
  PlatformPublicMeta,
} from './platform-governance';

export interface AdminMeResponse {
  userId: string;
  email: string;
  displayName?: string;
  role: "ADMIN" | "SUPER_ADMIN";
  permissions: string[];
}
