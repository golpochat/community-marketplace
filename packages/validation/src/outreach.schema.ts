import { z } from 'zod';

export const sellerLeadStatusSchema = z.enum([
  'new',
  'contacted',
  'replied',
  'onboarding',
  'listed',
  'won',
  'nurture',
  'lost',
]);

export const sellerLeadSourceSchema = z.enum([
  'maps',
  'walk',
  'facebook',
  'donedeal',
  'instagram',
  'referral',
  'other',
]);

export const outreachMergeFieldsSchema = z.object({
  firstName: z.string().trim().max(120).optional().nullable(),
  businessName: z.string().trim().max(200).optional().nullable(),
  email: z.string().trim().email().max(320),
});

export const outreachRecipientSchema = z.object({
  email: z.string().trim().email().max(320),
  firstName: z.string().trim().max(120).optional().nullable(),
  businessName: z.string().trim().max(200).optional().nullable(),
});

export const outreachTemplateCreateSchema = z.object({
  name: z.string().trim().min(1).max(120),
  subject: z.string().trim().min(1).max(200),
  bodyHtml: z.string().trim().min(1).max(50_000),
  bodyText: z.string().trim().min(1).max(20_000),
});

export const outreachTemplateUpdateSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  subject: z.string().trim().min(1).max(200).optional(),
  bodyHtml: z.string().trim().min(1).max(50_000).optional(),
  bodyText: z.string().trim().min(1).max(20_000).optional(),
});

export const outreachPreviewSchema = z.object({
  templateId: z.string().uuid().optional(),
  subject: z.string().trim().min(1).max(200).optional(),
  bodyHtml: z.string().trim().min(1).max(50_000).optional(),
  bodyText: z.string().trim().min(1).max(20_000).optional(),
  recipient: outreachRecipientSchema,
});

export const outreachSendSchema = z.object({
  templateId: z.string().uuid().optional().nullable(),
  subject: z.string().trim().min(1).max(200).optional(),
  bodyHtml: z.string().trim().min(1).max(50_000).optional(),
  bodyText: z.string().trim().min(1).max(20_000).optional(),
  recipient: outreachRecipientSchema,
});

export const outreachBulkSendSchema = z.object({
  templateId: z.string().uuid().optional().nullable(),
  subject: z.string().trim().min(1).max(200).optional(),
  bodyHtml: z.string().trim().min(1).max(50_000).optional(),
  bodyText: z.string().trim().min(1).max(20_000).optional(),
  recipients: z.array(outreachRecipientSchema).min(1).max(50),
});

export const outreachSendListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  batchId: z.string().uuid().optional(),
  email: z.string().trim().email().optional(),
});

export const sellerLeadCreateSchema = z.object({
  email: z.string().trim().email().max(320),
  contactName: z.string().trim().max(120).optional().nullable(),
  businessName: z.string().trim().min(1).max(200),
  area: z.string().trim().max(120).optional().nullable(),
  source: sellerLeadSourceSchema.default('other'),
  notes: z.string().trim().max(10_000).optional().nullable(),
  status: sellerLeadStatusSchema.optional(),
  nextFollowUpAt: z.string().datetime().optional().nullable(),
});

export const sellerLeadUpdateSchema = z.object({
  email: z.string().trim().email().max(320).optional(),
  contactName: z.string().trim().max(120).optional().nullable(),
  businessName: z.string().trim().min(1).max(200).optional(),
  area: z.string().trim().max(120).optional().nullable(),
  source: sellerLeadSourceSchema.optional(),
  notes: z.string().trim().max(10_000).optional().nullable(),
  status: sellerLeadStatusSchema.optional(),
  nextFollowUpAt: z.string().datetime().optional().nullable(),
});

export const sellerLeadListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: sellerLeadStatusSchema.optional(),
  area: z.string().trim().max(120).optional(),
  followUpDue: z
    .union([z.boolean(), z.enum(['true', 'false', '1', '0'])])
    .optional()
    .transform((v) => v === true || v === 'true' || v === '1'),
  q: z.string().trim().max(200).optional(),
});

export const sellerLeadImportRowSchema = z.object({
  email: z.string().trim().email().max(320),
  contactName: z.string().trim().max(120).optional().nullable(),
  businessName: z.string().trim().min(1).max(200),
  area: z.string().trim().max(120).optional().nullable(),
  source: sellerLeadSourceSchema.optional().default('other'),
});

export const sellerLeadImportSchema = z.object({
  rows: z.array(sellerLeadImportRowSchema).min(1).max(100),
});

export type OutreachTemplateCreateInput = z.infer<typeof outreachTemplateCreateSchema>;
export type OutreachTemplateUpdateInput = z.infer<typeof outreachTemplateUpdateSchema>;
export type OutreachPreviewInput = z.infer<typeof outreachPreviewSchema>;
export type OutreachSendInput = z.infer<typeof outreachSendSchema>;
export type OutreachBulkSendInput = z.infer<typeof outreachBulkSendSchema>;
export type OutreachSendListQueryInput = z.infer<typeof outreachSendListQuerySchema>;
export type SellerLeadCreateInput = z.infer<typeof sellerLeadCreateSchema>;
export type SellerLeadUpdateInput = z.infer<typeof sellerLeadUpdateSchema>;
export type SellerLeadListQueryInput = z.infer<typeof sellerLeadListQuerySchema>;
export type SellerLeadImportInput = z.infer<typeof sellerLeadImportSchema>;
