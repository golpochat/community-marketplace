'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

import type {
  OutreachBulkSendResult,
  OutreachEmailSend,
  OutreachEmailTemplate,
  OutreachPreviewResult,
  SellerLead,
  SellerLeadSource,
  SellerLeadStatus,
} from '@community-marketplace/types';
import { SELLER_LEAD_SOURCES, SELLER_LEAD_STATUSES } from '@community-marketplace/types';
import { Button, Input, Select, useAppFeedback, cn } from '@community-marketplace/ui';

import { DashboardPageShell } from '@/components/dashboard/async-resource';
import { DashboardSectionTabs } from '@/components/dashboard/dashboard-section-tabs';
import { useAdminServiceRole } from '@/hooks/use-admin-service-role';
import { parseOutreachCsv } from '@/lib/outreach-csv';
import { parseSellerLeadCsv } from '@/lib/seller-lead-csv';
import { outreachAdminService } from '@/services/outreach-admin.service';

type OutreachTab = 'compose' | 'templates' | 'history' | 'leads';
type ComposeMode = 'single' | 'bulk';

type ComposePrefill = {
  email: string;
  firstName: string;
  businessName: string;
};

const TABS: { id: OutreachTab; label: string }[] = [
  { id: 'compose', label: 'Compose' },
  { id: 'templates', label: 'Templates' },
  { id: 'history', label: 'History' },
  { id: 'leads', label: 'Leads' },
];

const STATUS_LABELS: Record<SellerLeadStatus, string> = {
  new: 'New',
  contacted: 'Contacted',
  replied: 'Replied',
  onboarding: 'Onboarding',
  listed: 'Listed',
  won: 'Won',
  nurture: 'Nurture',
  lost: 'Lost',
};

const SOURCE_LABELS: Record<SellerLeadSource, string> = {
  maps: 'Maps',
  walk: 'Walk',
  facebook: 'Facebook',
  donedeal: 'DoneDeal',
  instagram: 'Instagram',
  referral: 'Referral',
  other: 'Other',
};

export function AdminOutreachPage() {
  const role = useAdminServiceRole();
  const feedback = useAppFeedback();
  const [activeTab, setActiveTab] = useState<OutreachTab>('compose');
  const [templates, setTemplates] = useState<OutreachEmailTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [composePrefill, setComposePrefill] = useState<ComposePrefill | null>(null);

  const loadTemplates = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await outreachAdminService.listTemplates(role);
      setTemplates(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load templates');
    } finally {
      setLoading(false);
    }
  }, [role]);

  useEffect(() => {
    void loadTemplates();
  }, [loadTemplates]);

  return (
    <DashboardPageShell
      title="Seller Outreach"
      description="Invite local sellers and small businesses by email. Track Dublin leads in one place. Replies go to support@ — there is no in-app inbox."
      loading={loading && templates.length === 0}
      error={error}
    >
      <DashboardSectionTabs
        items={TABS}
        activeId={activeTab}
        onChange={(id) => setActiveTab(id as OutreachTab)}
      />

      {activeTab === 'compose' && (
        <ComposePanel
          templates={templates}
          prefill={composePrefill}
          onPrefillConsumed={() => setComposePrefill(null)}
          onSent={() => {
            feedback.success('Outreach email sent');
            setActiveTab('history');
          }}
          onError={(message) => feedback.error(message)}
        />
      )}

      {activeTab === 'templates' && (
        <TemplatesPanel
          templates={templates}
          onChanged={async () => {
            await loadTemplates();
          }}
          onError={(message) => feedback.error(message)}
          onSuccess={(message) => feedback.success(message)}
        />
      )}

      {activeTab === 'history' && <HistoryPanel />}

      {activeTab === 'leads' && (
        <LeadsPanel
          onEmailLead={(lead) => {
            setComposePrefill({
              email: lead.email,
              firstName: lead.contactName ?? '',
              businessName: lead.businessName,
            });
            setActiveTab('compose');
          }}
          onError={(message) => feedback.error(message)}
          onSuccess={(message) => feedback.success(message)}
        />
      )}
    </DashboardPageShell>
  );
}

function ComposePanel({
  templates,
  prefill,
  onPrefillConsumed,
  onSent,
  onError,
}: {
  templates: OutreachEmailTemplate[];
  prefill: ComposePrefill | null;
  onPrefillConsumed: () => void;
  onSent: () => void;
  onError: (message: string) => void;
}) {
  const role = useAdminServiceRole();
  const [mode, setMode] = useState<ComposeMode>('single');
  const [templateId, setTemplateId] = useState<string>('');
  const [firstName, setFirstName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [email, setEmail] = useState('');
  const [subjectOverride, setSubjectOverride] = useState('');
  const [bodyHtmlOverride, setBodyHtmlOverride] = useState('');
  const [bodyTextOverride, setBodyTextOverride] = useState('');
  const [csvText, setCsvText] = useState('');
  const [preview, setPreview] = useState<OutreachPreviewResult | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [bulkResult, setBulkResult] = useState<OutreachBulkSendResult | null>(null);

  useEffect(() => {
    if (!templateId && templates[0]) {
      setTemplateId(templates[0].id);
    }
  }, [templates, templateId]);

  useEffect(() => {
    if (!prefill) return;
    setMode('single');
    setEmail(prefill.email);
    setFirstName(prefill.firstName);
    setBusinessName(prefill.businessName);
    onPrefillConsumed();
  }, [prefill, onPrefillConsumed]);

  const selectedTemplate = useMemo(
    () => templates.find((t) => t.id === templateId) ?? null,
    [templates, templateId],
  );

  const bulkParsed = useMemo(() => parseOutreachCsv(csvText), [csvText]);

  async function handlePreview() {
    setBusy(true);
    setPreview(null);
    setPreviewOpen(false);
    try {
      const recipientEmail =
        mode === 'single' ? email.trim() : bulkParsed.rows[0]?.email || 'preview@example.com';
      const result = await outreachAdminService.preview(role, {
        templateId: templateId || undefined,
        subject: subjectOverride.trim() || undefined,
        bodyHtml: bodyHtmlOverride.trim() || undefined,
        bodyText: bodyTextOverride.trim() || undefined,
        recipient: {
          email: recipientEmail,
          firstName:
            mode === 'single'
              ? firstName || null
              : bulkParsed.rows[0]?.firstName || 'Alex',
          businessName:
            mode === 'single'
              ? businessName || null
              : bulkParsed.rows[0]?.businessName || 'Sample Business',
        },
      });
      setPreview(result);
      setPreviewOpen(true);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Preview failed');
    } finally {
      setBusy(false);
    }
  }

  async function handleSendSingle() {
    if (!email.trim()) {
      onError('Email is required');
      return;
    }
    setBusy(true);
    try {
      await outreachAdminService.send(role, {
        templateId: templateId || null,
        subject: subjectOverride.trim() || undefined,
        bodyHtml: bodyHtmlOverride.trim() || undefined,
        bodyText: bodyTextOverride.trim() || undefined,
        recipient: {
          email: email.trim(),
          firstName: firstName.trim() || null,
          businessName: businessName.trim() || null,
        },
      });
      onSent();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Send failed');
    } finally {
      setBusy(false);
    }
  }

  async function handleSendBulk() {
    if (bulkParsed.errors.length > 0 && bulkParsed.rows.length === 0) {
      onError(bulkParsed.errors[0] ?? 'Invalid CSV');
      return;
    }
    if (bulkParsed.rows.length === 0) {
      onError('No valid recipients');
      return;
    }
    if (
      !window.confirm(
        `Send outreach email to ${bulkParsed.rows.length} recipient(s)? Replies go to support@.`,
      )
    ) {
      return;
    }
    setBusy(true);
    setBulkResult(null);
    try {
      const result = await outreachAdminService.sendBulk(role, {
        templateId: templateId || null,
        subject: subjectOverride.trim() || undefined,
        bodyHtml: bodyHtmlOverride.trim() || undefined,
        bodyText: bodyTextOverride.trim() || undefined,
        recipients: bulkParsed.rows.map((row) => ({
          email: row.email,
          firstName: row.firstName ?? null,
          businessName: row.businessName ?? null,
        })),
      });
      setBulkResult(result);
      onSent();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Bulk send failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-6 max-w-2xl space-y-4">
      <div className="flex flex-wrap gap-2">
        <ModeChip active={mode === 'single'} onClick={() => setMode('single')} label="Single" />
        <ModeChip active={mode === 'bulk'} onClick={() => setMode('bulk')} label="Bulk (CSV)" />
      </div>

      <label className="block space-y-1.5">
        <span className="text-sm font-medium">Template</span>
        <Select value={templateId} onChange={(e) => setTemplateId(e.target.value)}>
          {templates.map((t) => (
            <option key={t.id} value={t.id}>
              {t.isSystem ? `${t.name} (system)` : t.name}
            </option>
          ))}
        </Select>
      </label>

      {mode === 'single' ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block space-y-1.5 sm:col-span-2">
            <span className="text-sm font-medium">Email</span>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seller@example.com"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">First name</span>
            <Input
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="Alex"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Business name</span>
            <Input
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="Optional"
            />
          </label>
        </div>
      ) : (
        <label className="block space-y-1.5">
          <span className="text-sm font-medium">Recipients CSV</span>
          <textarea
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            rows={8}
            placeholder={'email,firstName,businessName\nalex@shop.ie,Alex,Alex Furniture'}
            className="flex min-h-[80px] w-full rounded-lg border border-input bg-background px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <p className="text-xs text-[hsl(var(--dashboard-sidebar-muted))]">
            Max 50 rows. Header optional. Parsed: {bulkParsed.rows.length}
            {bulkParsed.errors.length > 0 ? ` · ${bulkParsed.errors.length} issue(s)` : ''}
          </p>
          {bulkParsed.errors.slice(0, 3).map((err) => (
            <p key={err} className="text-xs text-red-700">
              {err}
            </p>
          ))}
        </label>
      )}

      <details className="rounded-lg border border-[hsl(var(--dashboard-sidebar-border))] p-3">
        <summary className="cursor-pointer text-sm font-medium">
          Override subject / body (optional)
        </summary>
        <div className="mt-3 space-y-3">
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Subject override</span>
            <Input
              value={subjectOverride}
              onChange={(e) => setSubjectOverride(e.target.value)}
              placeholder={selectedTemplate?.subject ?? 'Leave blank to use template'}
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">HTML body override</span>
            <textarea
              value={bodyHtmlOverride}
              onChange={(e) => setBodyHtmlOverride(e.target.value)}
              rows={6}
              placeholder="Leave blank to use template. Tokens: {{firstName}} {{businessName}} {{email}}"
              className="flex min-h-[80px] w-full rounded-lg border border-input bg-background px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Text body override</span>
            <textarea
              value={bodyTextOverride}
              onChange={(e) => setBodyTextOverride(e.target.value)}
              rows={4}
              placeholder="Plain-text version (required if you override HTML)"
              className="flex min-h-[80px] w-full rounded-lg border border-input bg-background px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </label>
        </div>
      </details>

      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="secondary" disabled={busy} onClick={() => void handlePreview()}>
          Preview
        </Button>
        {mode === 'single' ? (
          <Button type="button" disabled={busy} onClick={() => void handleSendSingle()}>
            Send email
          </Button>
        ) : (
          <Button type="button" disabled={busy} onClick={() => void handleSendBulk()}>
            Send bulk ({bulkParsed.rows.length})
          </Button>
        )}
      </div>

      {bulkResult ? (
        <div className="rounded-lg border border-[hsl(var(--dashboard-sidebar-border))] p-3 text-sm">
          <p className="font-medium">Batch {bulkResult.batchId}</p>
          <ul className="mt-2 max-h-40 space-y-1 overflow-auto">
            {bulkResult.results.map((row) => (
              <li key={row.sendId} className="flex justify-between gap-2">
                <span>{row.email}</span>
                <span className={cn(row.status === 'sent' ? 'text-green-700' : 'text-red-700')}>
                  {row.status}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <OutreachPreviewModal
        open={previewOpen && Boolean(preview)}
        preview={preview}
        onOpenChange={(open) => {
          setPreviewOpen(open);
          if (!open) setPreview(null);
        }}
      />
    </div>
  );
}

function OutreachPreviewModal({
  open,
  preview,
  onOpenChange,
}: {
  open: boolean;
  preview: OutreachPreviewResult | null;
  onOpenChange: (open: boolean) => void;
}) {
  if (!open || !preview) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 sm:p-6">
      <button
        type="button"
        className="absolute inset-0 bg-black/55 backdrop-blur-[2px]"
        aria-label="Close preview"
        onClick={() => onOpenChange(false)}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="outreach-preview-title"
        className="relative z-10 flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-border bg-card shadow-xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div className="min-w-0">
            <h2 id="outreach-preview-title" className="text-lg font-semibold text-foreground">
              Email preview
            </h2>
            <p className="mt-1 truncate text-sm text-muted-foreground">{preview.subject}</p>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </div>
        <div className="min-h-0 flex-1 overflow-auto bg-[hsl(var(--dashboard-main-bg))] p-3 sm:p-4">
          <iframe
            title="Outreach email preview"
            className="h-[min(70vh,720px)] w-full rounded-lg border border-border bg-white"
            srcDoc={preview.html}
          />
        </div>
      </div>
    </div>
  );
}

function TemplatesPanel({
  templates,
  onChanged,
  onError,
  onSuccess,
}: {
  templates: OutreachEmailTemplate[];
  onChanged: () => Promise<void>;
  onError: (message: string) => void;
  onSuccess: (message: string) => void;
}) {
  const role = useAdminServiceRole();
  const [editingId, setEditingId] = useState<string | 'new' | null>(null);
  const [name, setName] = useState('');
  const [subject, setSubject] = useState('');
  const [bodyHtml, setBodyHtml] = useState('');
  const [bodyText, setBodyText] = useState('');
  const [busy, setBusy] = useState(false);

  function startCreate() {
    setEditingId('new');
    setName('');
    setSubject('');
    setBodyHtml('<p>Hi {{firstName}},</p>\n<p></p>');
    setBodyText('Hi {{firstName}},\n\n');
  }

  function startEdit(template: OutreachEmailTemplate) {
    setEditingId(template.id);
    setName(template.name);
    setSubject(template.subject);
    setBodyHtml(template.bodyHtml);
    setBodyText(template.bodyText);
  }

  async function save() {
    setBusy(true);
    try {
      if (editingId === 'new') {
        await outreachAdminService.createTemplate(role, { name, subject, bodyHtml, bodyText });
        onSuccess('Template created');
      } else if (editingId) {
        await outreachAdminService.updateTemplate(role, editingId, {
          name,
          subject,
          bodyHtml,
          bodyText,
        });
        onSuccess('Template saved');
      }
      setEditingId(null);
      await onChanged();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    if (!window.confirm('Delete this template?')) return;
    setBusy(true);
    try {
      await outreachAdminService.deleteTemplate(role, id);
      onSuccess('Template deleted');
      await onChanged();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Delete failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-6 space-y-4">
      <div className="flex justify-end">
        <Button type="button" onClick={startCreate}>
          New template
        </Button>
      </div>

      <div className="overflow-x-auto rounded-lg border border-[hsl(var(--dashboard-sidebar-border))]">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-[hsl(var(--dashboard-sidebar-active)/0.35)] text-xs uppercase tracking-wide text-[hsl(var(--dashboard-sidebar-muted))]">
            <tr>
              <th className="px-4 py-3 font-semibold">Name</th>
              <th className="px-4 py-3 font-semibold">Subject</th>
              <th className="px-4 py-3 font-semibold">Type</th>
              <th className="px-4 py-3 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {templates.map((template) => (
              <tr
                key={template.id}
                className="border-t border-[hsl(var(--dashboard-sidebar-border))]"
              >
                <td className="px-4 py-3 font-medium">{template.name}</td>
                <td className="px-4 py-3 text-[hsl(var(--dashboard-sidebar-muted))]">
                  {template.subject}
                </td>
                <td className="px-4 py-3">{template.isSystem ? 'System' : 'Custom'}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-2">
                    <Button type="button" variant="secondary" size="sm" onClick={() => startEdit(template)}>
                      Edit
                    </Button>
                    {!template.isSystem ? (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        disabled={busy}
                        onClick={() => void remove(template.id)}
                      >
                        Delete
                      </Button>
                    ) : null}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editingId ? (
        <div className="space-y-3 rounded-lg border border-[hsl(var(--dashboard-sidebar-border))] p-4">
          <h3 className="text-sm font-semibold">
            {editingId === 'new' ? 'New template' : 'Edit template'}
          </h3>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Name</span>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={
                editingId !== 'new' &&
                templates.find((t) => t.id === editingId)?.isSystem === true
              }
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Subject</span>
            <Input value={subject} onChange={(e) => setSubject(e.target.value)} />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">HTML body</span>
            <textarea
              value={bodyHtml}
              onChange={(e) => setBodyHtml(e.target.value)}
              rows={8}
              className="flex min-h-[80px] w-full rounded-lg border border-input bg-background px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Text body</span>
            <textarea
              value={bodyText}
              onChange={(e) => setBodyText(e.target.value)}
              rows={6}
              className="flex min-h-[80px] w-full rounded-lg border border-input bg-background px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </label>
          <p className="text-xs text-[hsl(var(--dashboard-sidebar-muted))]">
            Merge tokens: {'{{firstName}}'}, {'{{businessName}}'}, {'{{email}}'}
          </p>
          <div className="flex gap-2">
            <Button type="button" disabled={busy} onClick={() => void save()}>
              Save
            </Button>
            <Button type="button" variant="secondary" onClick={() => setEditingId(null)}>
              Cancel
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function HistoryPanel() {
  const role = useAdminServiceRole();
  const [items, setItems] = useState<OutreachEmailSend[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const limit = 20;

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await outreachAdminService.listSends(role, { page, limit });
      setItems(data.items);
      setTotal(data.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load history');
    } finally {
      setLoading(false);
    }
  }, [role, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="mt-6 space-y-4">
      {error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      ) : null}
      {loading ? (
        <p className="text-sm text-[hsl(var(--dashboard-sidebar-muted))]">Loading history…</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-[hsl(var(--dashboard-sidebar-muted))]">No outreach sends yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-[hsl(var(--dashboard-sidebar-border))]">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-[hsl(var(--dashboard-sidebar-active)/0.35)] text-xs uppercase tracking-wide text-[hsl(var(--dashboard-sidebar-muted))]">
              <tr>
                <th className="px-4 py-3 font-semibold">When</th>
                <th className="px-4 py-3 font-semibold">To</th>
                <th className="px-4 py-3 font-semibold">Business</th>
                <th className="px-4 py-3 font-semibold">Subject</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Sender</th>
              </tr>
            </thead>
            <tbody>
              {items.map((row) => (
                <tr
                  key={row.id}
                  className="border-t border-[hsl(var(--dashboard-sidebar-border))]"
                >
                  <td className="px-4 py-3 whitespace-nowrap">
                    {new Date(row.createdAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-3">
                    <div>{row.toEmail}</div>
                    {row.toFirstName ? (
                      <div className="text-xs text-[hsl(var(--dashboard-sidebar-muted))]">
                        {row.toFirstName}
                      </div>
                    ) : null}
                  </td>
                  <td className="px-4 py-3">{row.toBusinessName ?? '—'}</td>
                  <td className="px-4 py-3 max-w-[220px] truncate">{row.subject}</td>
                  <td className="px-4 py-3">
                    <span
                      className={cn(
                        'inline-flex rounded px-2 py-0.5 text-xs font-medium',
                        row.status === 'sent' && 'bg-green-100 text-green-800',
                        row.status === 'failed' && 'bg-red-100 text-red-800',
                        row.status === 'queued' && 'bg-amber-100 text-amber-800',
                      )}
                    >
                      {row.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-[hsl(var(--dashboard-sidebar-muted))]">
                    {row.sentByEmail ?? '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {totalPages > 1 ? (
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Previous
          </Button>
          <span className="text-sm text-[hsl(var(--dashboard-sidebar-muted))]">
            Page {page} / {totalPages}
          </span>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            Next
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function LeadsPanel({
  onEmailLead,
  onError,
  onSuccess,
}: {
  onEmailLead: (lead: SellerLead) => void;
  onError: (message: string) => void;
  onSuccess: (message: string) => void;
}) {
  const role = useAdminServiceRole();
  const [items, setItems] = useState<SellerLead[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<SellerLeadStatus | ''>('');
  const [areaFilter, setAreaFilter] = useState('');
  const [followUpDue, setFollowUpDue] = useState(false);
  const [search, setSearch] = useState('');
  const [statusCounts, setStatusCounts] = useState<Record<SellerLeadStatus, number> | null>(null);
  const [followUpsDueCount, setFollowUpsDueCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<SellerLead | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const limit = 20;

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await outreachAdminService.listLeads(role, {
        page,
        limit,
        status: statusFilter || undefined,
        area: areaFilter.trim() || undefined,
        followUpDue: followUpDue || undefined,
        q: search.trim() || undefined,
      });
      setItems(data.items);
      setTotal(data.total);
      setStatusCounts(data.statusCounts);
      setFollowUpsDueCount(data.followUpsDue);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load leads');
    } finally {
      setLoading(false);
    }
  }, [role, page, statusFilter, areaFilter, followUpDue, search]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="mt-6 space-y-4">
      {statusCounts ? (
        <div className="flex flex-wrap gap-2 text-xs">
          {SELLER_LEAD_STATUSES.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => {
                setStatusFilter((prev) => (prev === status ? '' : status));
                setPage(1);
              }}
              className={cn(
                'rounded-md border px-2.5 py-1 font-medium transition-colors',
                statusFilter === status
                  ? 'border-[hsl(var(--dashboard-accent))] bg-[hsl(var(--dashboard-accent))] text-white'
                  : 'border-[hsl(var(--dashboard-sidebar-border))] text-[hsl(var(--dashboard-main-fg))]',
              )}
            >
              {STATUS_LABELS[status]} {statusCounts[status]}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setFollowUpDue((v) => !v);
              setPage(1);
            }}
            className={cn(
              'rounded-md border px-2.5 py-1 font-medium transition-colors',
              followUpDue
                ? 'border-amber-600 bg-amber-600 text-white'
                : 'border-[hsl(var(--dashboard-sidebar-border))] text-[hsl(var(--dashboard-main-fg))]',
            )}
          >
            Follow-ups due {followUpsDueCount}
          </button>
        </div>
      ) : null}

      <div className="flex flex-wrap items-end gap-3">
        <label className="block min-w-[160px] flex-1 space-y-1.5">
          <span className="text-sm font-medium">Search</span>
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Email, business, area…"
          />
        </label>
        <label className="block w-40 space-y-1.5">
          <span className="text-sm font-medium">Area</span>
          <Input
            value={areaFilter}
            onChange={(e) => {
              setAreaFilter(e.target.value);
              setPage(1);
            }}
            placeholder="Sandyford"
          />
        </label>
        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={() => setShowCreate(true)}>
            Add lead
          </Button>
          <Button type="button" variant="secondary" onClick={() => setShowImport(true)}>
            Import CSV
          </Button>
        </div>
      </div>

      {error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      ) : null}

      {loading ? (
        <p className="text-sm text-[hsl(var(--dashboard-sidebar-muted))]">Loading leads…</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-[hsl(var(--dashboard-sidebar-muted))]">
          No leads yet. Add one or import a CSV from your Dublin hunt.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-[hsl(var(--dashboard-sidebar-border))]">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead className="bg-[hsl(var(--dashboard-sidebar-active)/0.35)] text-xs uppercase tracking-wide text-[hsl(var(--dashboard-sidebar-muted))]">
              <tr>
                <th className="px-4 py-3 font-semibold">Business</th>
                <th className="px-4 py-3 font-semibold">Contact</th>
                <th className="px-4 py-3 font-semibold">Area</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Follow-up</th>
                <th className="px-4 py-3 font-semibold">Sends</th>
                <th className="px-4 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((lead) => (
                <tr
                  key={lead.id}
                  className="border-t border-[hsl(var(--dashboard-sidebar-border))]"
                >
                  <td className="px-4 py-3">
                    <div className="font-medium">{lead.businessName}</div>
                    <div className="text-xs text-[hsl(var(--dashboard-sidebar-muted))]">
                      {SOURCE_LABELS[lead.source]}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div>{lead.email}</div>
                    {lead.contactName ? (
                      <div className="text-xs text-[hsl(var(--dashboard-sidebar-muted))]">
                        {lead.contactName}
                      </div>
                    ) : null}
                  </td>
                  <td className="px-4 py-3">{lead.area ?? '—'}</td>
                  <td className="px-4 py-3">{STATUS_LABELS[lead.status]}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {lead.nextFollowUpAt
                      ? new Date(lead.nextFollowUpAt).toLocaleDateString()
                      : '—'}
                  </td>
                  <td className="px-4 py-3">{lead.sendCount ?? 0}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      <Button type="button" size="sm" variant="secondary" onClick={() => setSelected(lead)}>
                        Open
                      </Button>
                      <Button type="button" size="sm" onClick={() => onEmailLead(lead)}>
                        Email
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {totalPages > 1 ? (
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Previous
          </Button>
          <span className="text-sm text-[hsl(var(--dashboard-sidebar-muted))]">
            Page {page} / {totalPages}
          </span>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            Next
          </Button>
        </div>
      ) : null}

      {showCreate ? (
        <LeadFormModal
          title="Add lead"
          onClose={() => setShowCreate(false)}
          onSubmit={async (input) => {
            await outreachAdminService.createLead(role, input);
            onSuccess('Lead created');
            setShowCreate(false);
            await load();
          }}
          onError={onError}
        />
      ) : null}

      {showImport ? (
        <LeadImportModal
          onClose={() => setShowImport(false)}
          onImported={async (result) => {
            onSuccess(`Import done: ${result.created} created, ${result.updated} updated`);
            setShowImport(false);
            await load();
          }}
          onError={onError}
        />
      ) : null}

      {selected ? (
        <LeadDrawer
          lead={selected}
          onClose={() => setSelected(null)}
          onEmail={() => {
            onEmailLead(selected);
            setSelected(null);
          }}
          onSaved={async (updated) => {
            onSuccess('Lead updated');
            setSelected(updated);
            await load();
          }}
          onError={onError}
        />
      ) : null}
    </div>
  );
}

function LeadFormModal({
  title,
  initial,
  onClose,
  onSubmit,
  onError,
}: {
  title: string;
  initial?: Partial<SellerLead>;
  onClose: () => void;
  onSubmit: (input: {
    email: string;
    contactName?: string | null;
    businessName: string;
    area?: string | null;
    source: SellerLeadSource;
    notes?: string | null;
    status?: SellerLeadStatus;
    nextFollowUpAt?: string | null;
  }) => Promise<void>;
  onError: (message: string) => void;
}) {
  const [email, setEmail] = useState(initial?.email ?? '');
  const [contactName, setContactName] = useState(initial?.contactName ?? '');
  const [businessName, setBusinessName] = useState(initial?.businessName ?? '');
  const [area, setArea] = useState(initial?.area ?? '');
  const [source, setSource] = useState<SellerLeadSource>(initial?.source ?? 'other');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [status, setStatus] = useState<SellerLeadStatus>(initial?.status ?? 'new');
  const [followUpDate, setFollowUpDate] = useState(
    initial?.nextFollowUpAt ? initial.nextFollowUpAt.slice(0, 10) : '',
  );
  const [busy, setBusy] = useState(false);

  async function handleSave() {
    if (!email.trim() || !businessName.trim()) {
      onError('Email and business name are required');
      return;
    }
    setBusy(true);
    try {
      await onSubmit({
        email: email.trim(),
        contactName: contactName.trim() || null,
        businessName: businessName.trim(),
        area: area.trim() || null,
        source,
        notes: notes.trim() || null,
        status,
        nextFollowUpAt: followUpDate ? new Date(`${followUpDate}T12:00:00.000Z`).toISOString() : null,
      });
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 sm:p-6">
      <button
        type="button"
        className="absolute inset-0 bg-black/55 backdrop-blur-[2px]"
        aria-label="Close"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-auto rounded-xl border border-border bg-card p-5 shadow-xl"
      >
        <h2 className="text-lg font-semibold">{title}</h2>
        <div className="mt-4 space-y-3">
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Email</span>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Contact name</span>
            <Input value={contactName} onChange={(e) => setContactName(e.target.value)} />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Business name</span>
            <Input value={businessName} onChange={(e) => setBusinessName(e.target.value)} />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Area</span>
            <Input value={area} onChange={(e) => setArea(e.target.value)} placeholder="Dundrum" />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Source</span>
            <Select value={source} onChange={(e) => setSource(e.target.value as SellerLeadSource)}>
              {SELLER_LEAD_SOURCES.map((s) => (
                <option key={s} value={s}>
                  {SOURCE_LABELS[s]}
                </option>
              ))}
            </Select>
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Status</span>
            <Select value={status} onChange={(e) => setStatus(e.target.value as SellerLeadStatus)}>
              {SELLER_LEAD_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </Select>
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Next follow-up</span>
            <Input
              type="date"
              value={followUpDate}
              onChange={(e) => setFollowUpDate(e.target.value)}
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Notes</span>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={4}
              className="flex min-h-[80px] w-full rounded-lg border border-input bg-background px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </label>
        </div>
        <div className="mt-4 flex gap-2">
          <Button type="button" disabled={busy} onClick={() => void handleSave()}>
            Save
          </Button>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </div>
    </div>
  );
}

function LeadImportModal({
  onClose,
  onImported,
  onError,
}: {
  onClose: () => void;
  onImported: (result: { created: number; updated: number; errors: string[] }) => Promise<void>;
  onError: (message: string) => void;
}) {
  const role = useAdminServiceRole();
  const [csvText, setCsvText] = useState('');
  const [busy, setBusy] = useState(false);
  const parsed = useMemo(() => parseSellerLeadCsv(csvText), [csvText]);

  async function handleImport() {
    if (parsed.rows.length === 0) {
      onError(parsed.errors[0] ?? 'No valid rows');
      return;
    }
    setBusy(true);
    try {
      const result = await outreachAdminService.importLeads(role, {
        rows: parsed.rows.map((row) => ({
          email: row.email,
          contactName: row.contactName ?? null,
          businessName: row.businessName,
          area: row.area ?? null,
          source: row.source ?? 'other',
        })),
      });
      await onImported(result);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Import failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 sm:p-6">
      <button
        type="button"
        className="absolute inset-0 bg-black/55 backdrop-blur-[2px]"
        aria-label="Close"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        className="relative z-10 max-h-[90vh] w-full max-w-xl overflow-auto rounded-xl border border-border bg-card p-5 shadow-xl"
      >
        <h2 className="text-lg font-semibold">Import leads CSV</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Columns: email,contactName,businessName,area,source — upsert by email, max 100.
        </p>
        <textarea
          value={csvText}
          onChange={(e) => setCsvText(e.target.value)}
          rows={10}
          placeholder={
            'email,contactName,businessName,area,source\nalex@shop.ie,Alex,Alex Furniture,Sandyford,maps'
          }
          className="mt-4 flex min-h-[80px] w-full rounded-lg border border-input bg-background px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <p className="mt-2 text-xs text-[hsl(var(--dashboard-sidebar-muted))]">
          Parsed: {parsed.rows.length}
          {parsed.errors.length > 0 ? ` · ${parsed.errors.length} issue(s)` : ''}
        </p>
        {parsed.errors.slice(0, 4).map((err) => (
          <p key={err} className="text-xs text-red-700">
            {err}
          </p>
        ))}
        <div className="mt-4 flex gap-2">
          <Button type="button" disabled={busy} onClick={() => void handleImport()}>
            Import ({parsed.rows.length})
          </Button>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </div>
    </div>
  );
}

function LeadDrawer({
  lead,
  onClose,
  onEmail,
  onSaved,
  onError,
}: {
  lead: SellerLead;
  onClose: () => void;
  onEmail: () => void;
  onSaved: (lead: SellerLead) => Promise<void>;
  onError: (message: string) => void;
}) {
  const role = useAdminServiceRole();
  const [editing, setEditing] = useState(false);
  const [sends, setSends] = useState<OutreachEmailSend[]>([]);
  const [sendsLoading, setSendsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function loadSends() {
      setSendsLoading(true);
      try {
        const data = await outreachAdminService.listSends(role, {
          email: lead.email,
          limit: 20,
        });
        if (!cancelled) setSends(data.items);
      } catch {
        if (!cancelled) setSends([]);
      } finally {
        if (!cancelled) setSendsLoading(false);
      }
    }
    void loadSends();
    return () => {
      cancelled = true;
    };
  }, [role, lead.email]);

  return (
    <div className="fixed inset-0 z-[80] flex justify-end">
      <button
        type="button"
        className="absolute inset-0 bg-black/45 backdrop-blur-[1px]"
        aria-label="Close lead"
        onClick={onClose}
      />
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col overflow-auto border-l border-border bg-card shadow-xl">
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-semibold">{lead.businessName}</h2>
            <p className="mt-0.5 truncate text-sm text-muted-foreground">{lead.email}</p>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>

        <div className="space-y-4 px-5 py-4">
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" onClick={onEmail}>
              Email
            </Button>
            <Button type="button" size="sm" variant="secondary" onClick={() => setEditing(true)}>
              Edit
            </Button>
          </div>

          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-xs text-muted-foreground">Status</dt>
              <dd className="font-medium">{STATUS_LABELS[lead.status]}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Source</dt>
              <dd className="font-medium">{SOURCE_LABELS[lead.source]}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Contact</dt>
              <dd className="font-medium">{lead.contactName ?? '—'}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Area</dt>
              <dd className="font-medium">{lead.area ?? '—'}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Follow-up</dt>
              <dd className="font-medium">
                {lead.nextFollowUpAt
                  ? new Date(lead.nextFollowUpAt).toLocaleDateString()
                  : '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Last contacted</dt>
              <dd className="font-medium">
                {lead.lastContactedAt
                  ? new Date(lead.lastContactedAt).toLocaleString()
                  : '—'}
              </dd>
            </div>
          </dl>

          {lead.notes ? (
            <div>
              <p className="text-xs text-muted-foreground">Notes</p>
              <p className="mt-1 whitespace-pre-wrap text-sm">{lead.notes}</p>
            </div>
          ) : null}

          <div>
            <p className="text-sm font-semibold">Send history</p>
            {sendsLoading ? (
              <p className="mt-2 text-sm text-muted-foreground">Loading…</p>
            ) : sends.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">No emails sent to this address yet.</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {sends.map((send) => (
                  <li
                    key={send.id}
                    className="rounded-lg border border-[hsl(var(--dashboard-sidebar-border))] px-3 py-2 text-sm"
                  >
                    <div className="flex justify-between gap-2">
                      <span className="truncate font-medium">{send.subject}</span>
                      <span
                        className={cn(
                          'shrink-0 text-xs',
                          send.status === 'sent' && 'text-green-700',
                          send.status === 'failed' && 'text-red-700',
                        )}
                      >
                        {send.status}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {new Date(send.createdAt).toLocaleString()}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </aside>

      {editing ? (
        <LeadFormModal
          title="Edit lead"
          initial={lead}
          onClose={() => setEditing(false)}
          onSubmit={async (input) => {
            const updated = await outreachAdminService.updateLead(role, lead.id, input);
            setEditing(false);
            await onSaved(updated);
          }}
          onError={onError}
        />
      ) : null}
    </div>
  );
}

function ModeChip({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'rounded-full border px-3 py-1 text-sm font-medium transition-colors',
        active
          ? 'border-[hsl(var(--dashboard-accent))] bg-[hsl(var(--dashboard-accent))] text-white'
          : 'border-[hsl(var(--dashboard-sidebar-border))] text-[hsl(var(--dashboard-main-fg))]',
      )}
    >
      {label}
    </button>
  );
}
