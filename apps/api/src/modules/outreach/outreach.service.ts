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
} from '@community-marketplace/types';
import type {
  OutreachBulkSendInput,
  OutreachPreviewInput,
  OutreachSendInput,
  OutreachSendListQueryInput,
  OutreachTemplateCreateInput,
  OutreachTemplateUpdateInput,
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

    const queued = await this.prisma.outreachEmailSend.create({
      data: {
        templateId: resolved.templateId,
        toEmail: input.recipient.email.toLowerCase(),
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
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
