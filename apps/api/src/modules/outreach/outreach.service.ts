import {
  BadRequestException,
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { randomUUID } from 'crypto';

import type {
  OutreachBulkSendResult,
  OutreachEmailSend,
  OutreachEmailTemplate,
  OutreachPreviewResult,
  OutreachSendListResponse,
  SellerLead,
  SellerLeadImportResult,
  SellerLeadListResponse,
  SellerLeadStatus,
} from '@community-marketplace/types';
import { SELLER_LEAD_STATUSES } from '@community-marketplace/types';
import type {
  OutreachBulkSendInput,
  OutreachPreviewInput,
  OutreachSendInput,
  OutreachSendListQueryInput,
  OutreachTemplateCreateInput,
  OutreachTemplateUpdateInput,
  SellerLeadCreateInput,
  SellerLeadImportInput,
  SellerLeadListQueryInput,
  SellerLeadUpdateInput,
} from '@community-marketplace/validation';

import { PrismaService } from '../../database/prisma.service';
import { EmailService } from '../../email/email.service';
import { LoggerLib } from '../../libs/logger.lib';
import { PlatformGovernanceService } from '../platform/platform-governance.service';
import {
  applyOutreachMerge,
  buildOutreachEmailDocument,
  resolveOutreachSupportEmail,
} from './outreach-content';
import { OUTREACH_SYSTEM_TEMPLATES } from './outreach-system-templates';

const BULK_SEND_DELAY_MS = 150;

@Injectable()
export class OutreachService implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    private readonly email: EmailService,
    private readonly governance: PlatformGovernanceService,
    private readonly logger: LoggerLib,
  ) {}

  async onModuleInit() {
    await this.ensureSystemTemplates();
  }

  async ensureSystemTemplates() {
    for (const template of OUTREACH_SYSTEM_TEMPLATES) {
      const existing = await this.prisma.outreachEmailTemplate.findFirst({
        where: { isSystem: true, name: template.name },
      });
      if (existing) continue;

      await this.prisma.outreachEmailTemplate.create({
        data: {
          name: template.name,
          subject: template.subject,
          bodyHtml: template.bodyHtml,
          bodyText: template.bodyText,
          isSystem: true,
        },
      });
    }
  }

  async listTemplates(): Promise<OutreachEmailTemplate[]> {
    const rows = await this.prisma.outreachEmailTemplate.findMany({
      orderBy: [{ isSystem: 'desc' }, { name: 'asc' }],
    });
    return rows.map((row) => this.mapTemplate(row));
  }

  async createTemplate(
    input: OutreachTemplateCreateInput,
    userId: string,
  ): Promise<OutreachEmailTemplate> {
    const row = await this.prisma.outreachEmailTemplate.create({
      data: {
        name: input.name,
        subject: input.subject,
        bodyHtml: input.bodyHtml,
        bodyText: input.bodyText,
        isSystem: false,
        createdByUserId: userId,
      },
    });
    return this.mapTemplate(row);
  }

  async updateTemplate(
    id: string,
    input: OutreachTemplateUpdateInput,
  ): Promise<OutreachEmailTemplate> {
    const existing = await this.prisma.outreachEmailTemplate.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Template not found');

    const row = await this.prisma.outreachEmailTemplate.update({
      where: { id },
      data: {
        ...(input.name !== undefined
          ? { name: existing.isSystem ? existing.name : input.name }
          : {}),
        ...(input.subject !== undefined ? { subject: input.subject } : {}),
        ...(input.bodyHtml !== undefined ? { bodyHtml: input.bodyHtml } : {}),
        ...(input.bodyText !== undefined ? { bodyText: input.bodyText } : {}),
      },
    });
    return this.mapTemplate(row);
  }

  async deleteTemplate(id: string): Promise<{ deleted: true }> {
    const existing = await this.prisma.outreachEmailTemplate.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Template not found');
    if (existing.isSystem) {
      throw new BadRequestException('System templates cannot be deleted');
    }
    await this.prisma.outreachEmailTemplate.delete({ where: { id } });
    return { deleted: true };
  }

  async preview(input: OutreachPreviewInput): Promise<OutreachPreviewResult> {
    const resolved = await this.resolveContent(input);
    const supportEmail = resolveOutreachSupportEmail(await this.governance.getSupportEmail());
    const document = buildOutreachEmailDocument({
      subject: resolved.subject,
      bodyHtml: resolved.bodyHtml,
      bodyText: resolved.bodyText,
      supportEmail,
      webAppUrl: process.env.WEB_APP_URL,
    });
    return document;
  }

  async sendOne(input: OutreachSendInput, userId: string): Promise<{ send: OutreachEmailSend }> {
    const result = await this.dispatchOne(input, userId, null);
    return { send: result };
  }

  async sendBulk(
    input: OutreachBulkSendInput,
    userId: string,
  ): Promise<OutreachBulkSendResult> {
    const batchId = randomUUID();
    const results: OutreachBulkSendResult['results'] = [];

    for (let i = 0; i < input.recipients.length; i += 1) {
      const recipient = input.recipients[i]!;
      try {
        const send = await this.dispatchOne(
          {
            templateId: input.templateId,
            subject: input.subject,
            bodyHtml: input.bodyHtml,
            bodyText: input.bodyText,
            recipient,
          },
          userId,
          batchId,
        );
        results.push({
          email: recipient.email,
          status: send.status,
          sendId: send.id,
          error: send.error,
        });
      } catch (error) {
        const detail = error instanceof Error ? error.message : String(error);
        const failed = await this.prisma.outreachEmailSend.create({
          data: {
            templateId: input.templateId ?? null,
            toEmail: recipient.email.toLowerCase(),
            toFirstName: recipient.firstName?.trim() || null,
            toBusinessName: recipient.businessName?.trim() || null,
            subject: input.subject?.trim() || '(failed before send)',
            bodyHtml: '',
            status: 'failed',
            error: detail,
            sentByUserId: userId,
            batchId,
          },
        });
        results.push({
          email: recipient.email,
          status: 'failed',
          sendId: failed.id,
          error: detail,
        });
      }

      if (i < input.recipients.length - 1) {
        await sleep(BULK_SEND_DELAY_MS);
      }
    }

    return { batchId, results };
  }

  async listSends(query: OutreachSendListQueryInput): Promise<OutreachSendListResponse> {
    const where = {
      ...(query.batchId ? { batchId: query.batchId } : {}),
      ...(query.email ? { toEmail: query.email.toLowerCase() } : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.outreachEmailSend.count({ where }),
      this.prisma.outreachEmailSend.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        include: {
          sentBy: { select: { email: true } },
          template: { select: { name: true } },
        },
      }),
    ]);

    return {
      items: rows.map((row) => this.mapSend(row)),
      total,
      page: query.page,
      limit: query.limit,
    };
  }

  async listLeads(query: SellerLeadListQueryInput): Promise<SellerLeadListResponse> {
    const now = new Date();
    const where = {
      ...(query.area ? { area: { equals: query.area, mode: 'insensitive' as const } } : {}),
      ...(query.followUpDue
        ? {
            nextFollowUpAt: { lte: now },
            ...(query.status
              ? { status: query.status }
              : { status: { notIn: ['won', 'lost'] as SellerLeadStatus[] } }),
          }
        : query.status
          ? { status: query.status }
          : {}),
      ...(query.q
        ? {
            OR: [
              { email: { contains: query.q, mode: 'insensitive' as const } },
              { businessName: { contains: query.q, mode: 'insensitive' as const } },
              { contactName: { contains: query.q, mode: 'insensitive' as const } },
              { area: { contains: query.q, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };

    const [total, rows, grouped, followUpsDue] = await Promise.all([
      this.prisma.sellerLead.count({ where }),
      this.prisma.sellerLead.findMany({
        where,
        orderBy: [{ nextFollowUpAt: 'asc' }, { updatedAt: 'desc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        include: {
          createdBy: { select: { email: true } },
          _count: { select: { sends: true } },
        },
      }),
      this.prisma.sellerLead.groupBy({
        by: ['status'],
        _count: { _all: true },
      }),
      this.prisma.sellerLead.count({
        where: {
          nextFollowUpAt: { lte: now },
          status: { notIn: ['won', 'lost'] },
        },
      }),
    ]);

    const statusCounts = Object.fromEntries(
      SELLER_LEAD_STATUSES.map((status) => [status, 0]),
    ) as Record<SellerLeadStatus, number>;
    for (const row of grouped) {
      statusCounts[row.status] = row._count._all;
    }

    return {
      items: rows.map((row) => this.mapLead(row)),
      total,
      page: query.page,
      limit: query.limit,
      statusCounts,
      followUpsDue,
    };
  }

  async createLead(input: SellerLeadCreateInput, userId: string): Promise<SellerLead> {
    const email = input.email.trim().toLowerCase();
    const existing = await this.prisma.sellerLead.findUnique({ where: { email } });
    if (existing) {
      throw new BadRequestException(`Lead already exists for ${email}`);
    }

    const row = await this.prisma.sellerLead.create({
      data: {
        email,
        contactName: input.contactName?.trim() || null,
        businessName: input.businessName.trim(),
        area: input.area?.trim() || null,
        source: input.source,
        notes: input.notes?.trim() || null,
        status: input.status ?? 'new',
        nextFollowUpAt: input.nextFollowUpAt ? new Date(input.nextFollowUpAt) : null,
        createdByUserId: userId,
      },
      include: {
        createdBy: { select: { email: true } },
        _count: { select: { sends: true } },
      },
    });
    return this.mapLead(row);
  }

  async updateLead(id: string, input: SellerLeadUpdateInput): Promise<SellerLead> {
    const existing = await this.prisma.sellerLead.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Lead not found');

    if (input.email && input.email.trim().toLowerCase() !== existing.email) {
      const clash = await this.prisma.sellerLead.findUnique({
        where: { email: input.email.trim().toLowerCase() },
      });
      if (clash) throw new BadRequestException(`Lead already exists for ${input.email}`);
    }

    const row = await this.prisma.sellerLead.update({
      where: { id },
      data: {
        ...(input.email !== undefined ? { email: input.email.trim().toLowerCase() } : {}),
        ...(input.contactName !== undefined
          ? { contactName: input.contactName?.trim() || null }
          : {}),
        ...(input.businessName !== undefined ? { businessName: input.businessName.trim() } : {}),
        ...(input.area !== undefined ? { area: input.area?.trim() || null } : {}),
        ...(input.source !== undefined ? { source: input.source } : {}),
        ...(input.notes !== undefined ? { notes: input.notes?.trim() || null } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(input.nextFollowUpAt !== undefined
          ? { nextFollowUpAt: input.nextFollowUpAt ? new Date(input.nextFollowUpAt) : null }
          : {}),
      },
      include: {
        createdBy: { select: { email: true } },
        _count: { select: { sends: true } },
      },
    });
    return this.mapLead(row);
  }

  async importLeads(
    input: SellerLeadImportInput,
    userId: string,
  ): Promise<SellerLeadImportResult> {
    let created = 0;
    let updated = 0;
    const errors: string[] = [];

    for (let i = 0; i < input.rows.length; i += 1) {
      const row = input.rows[i]!;
      const email = row.email.trim().toLowerCase();
      try {
        const existing = await this.prisma.sellerLead.findUnique({ where: { email } });
        if (existing) {
          await this.prisma.sellerLead.update({
            where: { id: existing.id },
            data: {
              contactName: row.contactName?.trim() || existing.contactName,
              businessName: row.businessName.trim(),
              area: row.area?.trim() || existing.area,
              source: row.source ?? existing.source,
            },
          });
          updated += 1;
        } else {
          await this.prisma.sellerLead.create({
            data: {
              email,
              contactName: row.contactName?.trim() || null,
              businessName: row.businessName.trim(),
              area: row.area?.trim() || null,
              source: row.source ?? 'other',
              createdByUserId: userId,
            },
          });
          created += 1;
        }
      } catch (error) {
        const detail = error instanceof Error ? error.message : String(error);
        errors.push(`Row ${i + 1} (${email}): ${detail}`);
      }
    }

    return { created, updated, errors };
  }

  private async dispatchOne(
    input: OutreachSendInput,
    userId: string,
    batchId: string | null,
  ): Promise<OutreachEmailSend> {
    const resolved = await this.resolveContent(input);
    const supportEmail = resolveOutreachSupportEmail(await this.governance.getSupportEmail());
    const document = buildOutreachEmailDocument({
      subject: resolved.subject,
      bodyHtml: resolved.bodyHtml,
      bodyText: resolved.bodyText,
      supportEmail,
      webAppUrl: process.env.WEB_APP_URL,
    });

    const toEmail = input.recipient.email.trim().toLowerCase();
    const lead = await this.prisma.sellerLead.findUnique({ where: { email: toEmail } });

    const queued = await this.prisma.outreachEmailSend.create({
      data: {
        templateId: resolved.templateId,
        leadId: lead?.id ?? null,
        toEmail,
        toFirstName: input.recipient.firstName?.trim() || null,
        toBusinessName: input.recipient.businessName?.trim() || null,
        subject: document.subject,
        bodyHtml: document.html,
        status: 'queued',
        sentByUserId: userId,
        batchId,
      },
      include: {
        sentBy: { select: { email: true } },
        template: { select: { name: true } },
      },
    });

    try {
      const outcome = await this.email.send(
        {
          to: input.recipient.email.trim(),
          subject: document.subject,
          html: document.html,
          text: document.text,
          replyTo: supportEmail,
        },
        'OutreachService.send',
      );

      if (!outcome.sent && outcome.mode !== 'stub') {
        const failed = await this.prisma.outreachEmailSend.update({
          where: { id: queued.id },
          data: {
            status: 'failed',
            error: `Email provider did not send (${outcome.provider})`,
          },
          include: {
            sentBy: { select: { email: true } },
            template: { select: { name: true } },
          },
        });
        return this.mapSend(failed);
      }

      const sent = await this.prisma.outreachEmailSend.update({
        where: { id: queued.id },
        data: {
          status: 'sent',
          providerMessageId: outcome.messageId ?? null,
          error: null,
        },
        include: {
          sentBy: { select: { email: true } },
          template: { select: { name: true } },
        },
      });

      if (lead) {
        await this.markLeadContacted(lead.id, lead.status);
      }

      return this.mapSend(sent);
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      this.logger.error('OutreachService', `Send failed to ${input.recipient.email}`, undefined, {
        detail,
      });
      const failed = await this.prisma.outreachEmailSend.update({
        where: { id: queued.id },
        data: { status: 'failed', error: detail },
        include: {
          sentBy: { select: { email: true } },
          template: { select: { name: true } },
        },
      });
      return this.mapSend(failed);
    }
  }

  private async markLeadContacted(leadId: string, currentStatus: SellerLeadStatus) {
    await this.prisma.sellerLead.update({
      where: { id: leadId },
      data: {
        lastContactedAt: new Date(),
        ...(currentStatus === 'new' ? { status: 'contacted' as const } : {}),
      },
    });
  }

  private async resolveContent(input: {
    templateId?: string | null;
    subject?: string;
    bodyHtml?: string;
    bodyText?: string;
    recipient: { email: string; firstName?: string | null; businessName?: string | null };
  }) {
    let subject = input.subject?.trim() ?? '';
    let bodyHtml = input.bodyHtml?.trim() ?? '';
    let bodyText = input.bodyText?.trim() ?? '';
    let templateId: string | null = input.templateId ?? null;

    if (templateId) {
      const template = await this.prisma.outreachEmailTemplate.findUnique({
        where: { id: templateId },
      });
      if (!template) throw new NotFoundException('Template not found');
      subject = subject || template.subject;
      bodyHtml = bodyHtml || template.bodyHtml;
      bodyText = bodyText || template.bodyText;
    }

    if (!subject || !bodyHtml || !bodyText) {
      throw new BadRequestException(
        'Provide a templateId or subject, bodyHtml, and bodyText',
      );
    }

    const mergeValues = {
      email: input.recipient.email,
      firstName: input.recipient.firstName,
      businessName: input.recipient.businessName,
    };

    return {
      templateId,
      subject: applyOutreachMerge(subject, mergeValues),
      bodyHtml: applyOutreachMerge(bodyHtml, mergeValues),
      bodyText: applyOutreachMerge(bodyText, mergeValues),
    };
  }

  private mapTemplate(row: {
    id: string;
    name: string;
    subject: string;
    bodyHtml: string;
    bodyText: string;
    isSystem: boolean;
    createdByUserId: string | null;
    createdAt: Date;
    updatedAt: Date;
  }): OutreachEmailTemplate {
    return {
      id: row.id,
      name: row.name,
      subject: row.subject,
      bodyHtml: row.bodyHtml,
      bodyText: row.bodyText,
      isSystem: row.isSystem,
      createdByUserId: row.createdByUserId,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  private mapSend(row: {
    id: string;
    templateId: string | null;
    leadId?: string | null;
    toEmail: string;
    toFirstName: string | null;
    toBusinessName: string | null;
    subject: string;
    bodyHtml: string;
    status: 'queued' | 'sent' | 'failed';
    providerMessageId: string | null;
    error: string | null;
    sentByUserId: string;
    batchId: string | null;
    createdAt: Date;
    updatedAt: Date;
    sentBy?: { email: string } | null;
    template?: { name: string } | null;
  }): OutreachEmailSend {
    return {
      id: row.id,
      templateId: row.templateId,
      leadId: row.leadId ?? null,
      toEmail: row.toEmail,
      toFirstName: row.toFirstName,
      toBusinessName: row.toBusinessName,
      subject: row.subject,
      bodyHtml: row.bodyHtml,
      status: row.status,
      providerMessageId: row.providerMessageId,
      error: row.error,
      sentByUserId: row.sentByUserId,
      batchId: row.batchId,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      sentByEmail: row.sentBy?.email ?? null,
      templateName: row.template?.name ?? null,
    };
  }

  private mapLead(row: {
    id: string;
    email: string;
    contactName: string | null;
    businessName: string;
    area: string | null;
    source: SellerLead['source'];
    notes: string | null;
    status: SellerLeadStatus;
    nextFollowUpAt: Date | null;
    lastContactedAt: Date | null;
    createdByUserId: string | null;
    createdAt: Date;
    updatedAt: Date;
    createdBy?: { email: string } | null;
    _count?: { sends: number };
  }): SellerLead {
    return {
      id: row.id,
      email: row.email,
      contactName: row.contactName,
      businessName: row.businessName,
      area: row.area,
      source: row.source,
      notes: row.notes,
      status: row.status,
      nextFollowUpAt: row.nextFollowUpAt?.toISOString() ?? null,
      lastContactedAt: row.lastContactedAt?.toISOString() ?? null,
      createdByUserId: row.createdByUserId,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      createdByEmail: row.createdBy?.email ?? null,
      sendCount: row._count?.sends ?? 0,
    };
  }
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
