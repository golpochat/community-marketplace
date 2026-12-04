import type {
  OutreachBulkSendResult,
  OutreachEmailSend,
  OutreachEmailTemplate,
  OutreachPreviewResult,
  OutreachSendListResponse,
  OutreachSendResult,
  SellerLead,
  SellerLeadImportResult,
  SellerLeadListResponse,
  SellerLeadStatus,
} from '@community-marketplace/types';
import type {
  OutreachBulkSendInput,
  OutreachPreviewInput,
  OutreachSendInput,
  OutreachTemplateCreateInput,
  OutreachTemplateUpdateInput,
  SellerLeadCreateInput,
  SellerLeadImportInput,
  SellerLeadUpdateInput,
} from '@community-marketplace/validation';

import { adminApiPath, type AdminApiRole } from '@/lib/admin-api-routes';
import { apiClient } from '@/lib/api-client';

export const outreachAdminService = {
  async listTemplates(role: AdminApiRole): Promise<OutreachEmailTemplate[]> {
    const response = await apiClient<OutreachEmailTemplate[]>(
      adminApiPath(role, '/outreach/templates'),
    );
    return response.data ?? [];
  },

  async createTemplate(
    role: AdminApiRole,
    input: OutreachTemplateCreateInput,
  ): Promise<OutreachEmailTemplate> {
    const response = await apiClient<OutreachEmailTemplate>(
      adminApiPath(role, '/outreach/templates'),
      { method: 'POST', body: JSON.stringify(input) },
    );
    return response.data!;
  },

  async updateTemplate(
    role: AdminApiRole,
    id: string,
    input: OutreachTemplateUpdateInput,
  ): Promise<OutreachEmailTemplate> {
    const response = await apiClient<OutreachEmailTemplate>(
      adminApiPath(role, `/outreach/templates/${id}`),
      { method: 'PATCH', body: JSON.stringify(input) },
    );
    return response.data!;
  },

  async deleteTemplate(role: AdminApiRole, id: string): Promise<void> {
    await apiClient(adminApiPath(role, `/outreach/templates/${id}`), { method: 'DELETE' });
  },

  async preview(role: AdminApiRole, input: OutreachPreviewInput): Promise<OutreachPreviewResult> {
    const response = await apiClient<OutreachPreviewResult>(
      adminApiPath(role, '/outreach/preview'),
      { method: 'POST', body: JSON.stringify(input) },
    );
    return response.data!;
  },

  async send(role: AdminApiRole, input: OutreachSendInput): Promise<OutreachSendResult> {
    const response = await apiClient<OutreachSendResult>(adminApiPath(role, '/outreach/send'), {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return response.data!;
  },

  async sendBulk(
    role: AdminApiRole,
    input: OutreachBulkSendInput,
  ): Promise<OutreachBulkSendResult> {
    const response = await apiClient<OutreachBulkSendResult>(
      adminApiPath(role, '/outreach/send-bulk'),
      { method: 'POST', body: JSON.stringify(input) },
    );
    return response.data!;
  },

  async listSends(
    role: AdminApiRole,
    params: { page?: number; limit?: number; batchId?: string; email?: string } = {},
  ): Promise<OutreachSendListResponse> {
    const query = new URLSearchParams();
    if (params.page) query.set('page', String(params.page));
    if (params.limit) query.set('limit', String(params.limit));
    if (params.batchId) query.set('batchId', params.batchId);
    if (params.email) query.set('email', params.email);
    const suffix = query.toString() ? `?${query.toString()}` : '';
    const response = await apiClient<OutreachSendListResponse>(
      `${adminApiPath(role, '/outreach/sends')}${suffix}`,
    );
    return (
      response.data ?? {
        items: [] as OutreachEmailSend[],
        total: 0,
        page: params.page ?? 1,
        limit: params.limit ?? 20,
      }
    );
  },

  async listLeads(
    role: AdminApiRole,
    params: {
      page?: number;
      limit?: number;
      status?: SellerLeadStatus;
      area?: string;
      followUpDue?: boolean;
      q?: string;
    } = {},
  ): Promise<SellerLeadListResponse> {
    const query = new URLSearchParams();
    if (params.page) query.set('page', String(params.page));
    if (params.limit) query.set('limit', String(params.limit));
    if (params.status) query.set('status', params.status);
    if (params.area) query.set('area', params.area);
    if (params.followUpDue) query.set('followUpDue', 'true');
    if (params.q) query.set('q', params.q);
    const suffix = query.toString() ? `?${query.toString()}` : '';
    const response = await apiClient<SellerLeadListResponse>(
      `${adminApiPath(role, '/outreach/leads')}${suffix}`,
    );
    return (
      response.data ?? {
        items: [] as SellerLead[],
        total: 0,
        page: params.page ?? 1,
        limit: params.limit ?? 20,
        statusCounts: {
          new: 0,
          contacted: 0,
          replied: 0,
          onboarding: 0,
          listed: 0,
          won: 0,
          nurture: 0,
          lost: 0,
        },
        followUpsDue: 0,
      }
    );
  },

  async createLead(role: AdminApiRole, input: SellerLeadCreateInput): Promise<SellerLead> {
    const response = await apiClient<SellerLead>(adminApiPath(role, '/outreach/leads'), {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return response.data!;
  },

  async updateLead(
    role: AdminApiRole,
    id: string,
    input: SellerLeadUpdateInput,
  ): Promise<SellerLead> {
    const response = await apiClient<SellerLead>(adminApiPath(role, `/outreach/leads/${id}`), {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
    return response.data!;
  },

  async importLeads(
    role: AdminApiRole,
    input: SellerLeadImportInput,
  ): Promise<SellerLeadImportResult> {
    const response = await apiClient<SellerLeadImportResult>(
      adminApiPath(role, '/outreach/leads/import'),
      { method: 'POST', body: JSON.stringify(input) },
    );
    return response.data!;
  },
};
