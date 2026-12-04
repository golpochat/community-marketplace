'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

import type {
  OutreachBulkSendResult,
  OutreachEmailSend,
  OutreachEmailTemplate,
  OutreachPreviewResult,
} from '@community-marketplace/types';
import { Button, Input, Select, useAppFeedback, cn } from '@community-marketplace/ui';

import { DashboardPageShell } from '@/components/dashboard/async-resource';
import { DashboardSectionTabs } from '@/components/dashboard/dashboard-section-tabs';
import { useAdminServiceRole } from '@/hooks/use-admin-service-role';
import { parseOutreachCsv } from '@/lib/outreach-csv';
import { outreachAdminService } from '@/services/outreach-admin.service';

type OutreachTab = 'compose' | 'templates' | 'history';
type ComposeMode = 'single' | 'bulk';

const TABS: { id: OutreachTab; label: string }[] = [
  { id: 'compose', label: 'Compose' },
  { id: 'templates', label: 'Templates' },
  { id: 'history', label: 'History' },
];

export function AdminOutreachPage() {
  const role = useAdminServiceRole();
  const feedback = useAppFeedback();
  const [activeTab, setActiveTab] = useState<OutreachTab>('compose');
  const [templates, setTemplates] = useState<OutreachEmailTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
      description="Invite local sellers and small businesses by email. Replies go to support@ — there is no in-app inbox."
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
    </DashboardPageShell>
  );
}

function ComposePanel({
  templates,
  onSent,
  onError,
}: {
  templates: OutreachEmailTemplate[];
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
