export type OutreachEmailSendStatus = 'queued' | 'sent' | 'failed';

export type SellerLeadStatus =
  | 'new'
  | 'contacted'
  | 'replied'
  | 'onboarding'
  | 'listed'
  | 'won'
  | 'nurture'
  | 'lost';

export type SellerLeadSource =
  | 'maps'
  | 'walk'
  | 'facebook'
  | 'donedeal'
  | 'instagram'
  | 'referral'
  | 'other';

export const SELLER_LEAD_STATUSES: readonly SellerLeadStatus[] = [
  'new',
  'contacted',
  'replied',
  'onboarding',
  'listed',
  'won',
  'nurture',
  'lost',
] as const;

export const SELLER_LEAD_SOURCES: readonly SellerLeadSource[] = [
  'maps',
  'walk',
  'facebook',
  'donedeal',
  'instagram',
  'referral',
  'other',
] as const;

export interface OutreachEmailTemplate {
  id: string;
  name: string;
  subject: string;
  bodyHtml: string;
  bodyText: string;
  isSystem: boolean;
  createdByUserId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface OutreachRecipient {
  email: string;
  firstName?: string | null;
  businessName?: string | null;
}

export interface OutreachEmailSend {
  id: string;
  templateId: string | null;
  leadId?: string | null;
  toEmail: string;
  toFirstName: string | null;
  toBusinessName: string | null;
  subject: string;
  bodyHtml: string;
  status: OutreachEmailSendStatus;
  providerMessageId: string | null;
  error: string | null;
  sentByUserId: string;
  batchId: string | null;
  createdAt: string;
  updatedAt: string;
  sentByEmail?: string | null;
  templateName?: string | null;
}

export interface OutreachPreviewResult {
  subject: string;
  html: string;
  text: string;
}

export interface OutreachSendResult {
  send: OutreachEmailSend;
}

export interface OutreachBulkSendResult {
  batchId: string;
  results: Array<{
    email: string;
    status: OutreachEmailSendStatus;
    sendId: string;
    error?: string | null;
  }>;
}

export interface OutreachSendListResponse {
  items: OutreachEmailSend[];
  total: number;
  page: number;
  limit: number;
}

export interface SellerLead {
  id: string;
  email: string;
  contactName: string | null;
  businessName: string;
  area: string | null;
  source: SellerLeadSource;
  notes: string | null;
  status: SellerLeadStatus;
  nextFollowUpAt: string | null;
  lastContactedAt: string | null;
  createdByUserId: string | null;
  createdAt: string;
  updatedAt: string;
  createdByEmail?: string | null;
  sendCount?: number;
}

export interface SellerLeadListResponse {
  items: SellerLead[];
  total: number;
  page: number;
  limit: number;
  statusCounts: Record<SellerLeadStatus, number>;
  followUpsDue: number;
}

export interface SellerLeadImportResult {
  created: number;
  updated: number;
  errors: string[];
}
