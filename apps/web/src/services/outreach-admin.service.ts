import type {
  OutreachBulkSendResult,
  OutreachEmailSend,
  OutreachEmailTemplate,
  OutreachPreviewResult,
  OutreachSendListResponse,
  OutreachSendResult,
} from '@community-marketplace/types';
import type {
  OutreachBulkSendInput,
  OutreachPreviewInput,
  OutreachSendInput,
  OutreachTemplateCreateInput,
  OutreachTemplateUpdateInput,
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
};
