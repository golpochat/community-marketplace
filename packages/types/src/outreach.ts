export type OutreachEmailSendStatus = 'queued' | 'sent' | 'failed';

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
