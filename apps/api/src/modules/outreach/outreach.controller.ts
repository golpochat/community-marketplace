import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';

import { PERMISSIONS } from '@community-marketplace/types';
import {
  outreachBulkSendSchema,
  outreachPreviewSchema,
  outreachSendListQuerySchema,
  outreachSendSchema,
  outreachTemplateCreateSchema,
  outreachTemplateUpdateSchema,
  sellerLeadCreateSchema,
  sellerLeadImportSchema,
  sellerLeadListQuerySchema,
  sellerLeadUpdateSchema,
} from '@community-marketplace/validation';

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions, RequireRole } from '../../common/decorators/rbac.decorator';
import { OutreachService } from './outreach.service';

@RequireRole('ADMIN', 'SUPER_ADMIN')
@RequirePermissions(PERMISSIONS.SEND_SELLER_OUTREACH)
@Controller('admin/outreach')
export class OutreachController {
  constructor(private readonly outreach: OutreachService) {}

  @Get('templates')
  listTemplates() {
    return this.outreach.listTemplates();
  }

  @Post('templates')
  createTemplate(@CurrentUser() user: AuthenticatedUser, @Body() body: unknown) {
    return this.outreach.createTemplate(outreachTemplateCreateSchema.parse(body), user.id);
  }

  @Patch('templates/:id')
  updateTemplate(@Param('id') id: string, @Body() body: unknown) {
    return this.outreach.updateTemplate(id, outreachTemplateUpdateSchema.parse(body));
  }

  @Delete('templates/:id')
  deleteTemplate(@Param('id') id: string) {
    return this.outreach.deleteTemplate(id);
  }

  @Post('preview')
  preview(@Body() body: unknown) {
    return this.outreach.preview(outreachPreviewSchema.parse(body));
  }

  @Post('send')
  send(@CurrentUser() user: AuthenticatedUser, @Body() body: unknown) {
    return this.outreach.sendOne(outreachSendSchema.parse(body), user.id);
  }

  @Post('send-bulk')
  sendBulk(@CurrentUser() user: AuthenticatedUser, @Body() body: unknown) {
    return this.outreach.sendBulk(outreachBulkSendSchema.parse(body), user.id);
  }

  @Get('sends')
  listSends(@Query() query: Record<string, string | undefined>) {
    return this.outreach.listSends(
      outreachSendListQuerySchema.parse({
        page: query.page,
        limit: query.limit,
        batchId: query.batchId,
        email: query.email,
      }),
    );
  }

  @Get('leads')
  listLeads(@Query() query: Record<string, string | undefined>) {
    return this.outreach.listLeads(
      sellerLeadListQuerySchema.parse({
        page: query.page,
        limit: query.limit,
        status: query.status,
        area: query.area,
        followUpDue: query.followUpDue,
        q: query.q,
      }),
    );
  }

  @Post('leads')
  createLead(@CurrentUser() user: AuthenticatedUser, @Body() body: unknown) {
    return this.outreach.createLead(sellerLeadCreateSchema.parse(body), user.id);
  }

  @Patch('leads/:id')
  updateLead(@Param('id') id: string, @Body() body: unknown) {
    return this.outreach.updateLead(id, sellerLeadUpdateSchema.parse(body));
  }

  @Post('leads/import')
  importLeads(@CurrentUser() user: AuthenticatedUser, @Body() body: unknown) {
    return this.outreach.importLeads(sellerLeadImportSchema.parse(body), user.id);
  }
}
