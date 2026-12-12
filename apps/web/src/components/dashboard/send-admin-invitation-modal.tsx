'use client';

import { DismissibleOverlay } from '@/components/shared/dismissible-overlay';
import { useEffect, useState } from 'react';

import { Button, Input, Label, Select } from '@community-marketplace/ui';

import { dashboardModalPanelClass } from '@/lib/modal-chrome';
import {
  adminService,
  type AdminInviteableRoleRow,
  type CreateAdminInvitationInput,
} from '@/services/admin.service';

interface SendAdminInvitationModalProps {
  open: boolean;
  onClose: () => void;
  onSent: () => void;
}

export function SendAdminInvitationModal({ open, onClose, onSent }: SendAdminInvitationModalProps) {
  const [roles, setRoles] = useState<AdminInviteableRoleRow[]>([]);
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [roleId, setRoleId] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingRoles, setLoadingRoles] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setLoadingRoles(true);
    void adminService
      .listInviteableRoles()
      .then((items) => {
        setRoles(items);
        setRoleId((current) => current || items[0]?.id || '');
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoadingRoles(false));
  }, [open]);

  useEffect(() => {
    if (!open) {
      setEmail('');
      setDisplayName('');
      setRoleId('');
      setError(null);
    }
  }, [open]);

  if (!open) return null;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const payload: CreateAdminInvitationInput = {
        email: email.trim(),
        displayName: displayName.trim(),
        roleId,
      };
      await adminService.createAdminInvitation(payload);
      onSent();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send invitation');
    } finally {
      setLoading(false);
    }
  };

  const selectedRole = roles.find((role) => role.id === roleId);

  return (
    <DismissibleOverlay open={open} onClose={onClose} className="z-[70]">
      <div className={dashboardModalPanelClass('max-w-md p-0')}>
        <div className="flex items-center justify-between border-b border-[hsl(var(--dashboard-sidebar-border))] px-6 py-4">
          <h3 className="text-lg font-semibold text-[hsl(var(--dashboard-main-fg))]">Send invitation</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-[hsl(var(--dashboard-sidebar-muted))] hover:bg-[hsl(var(--dashboard-sidebar-active)/0.5)] hover:text-[hsl(var(--dashboard-main-fg))]"
            aria-label="Close"
          >
            ×
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          <div className="space-y-2">
            <Label htmlFor="invite-email">Email</Label>
            <Input
              id="invite-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="invite-name">Name</Label>
            <Input
              id="invite-name"
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              autoComplete="name"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="invite-role">Role</Label>
            <Select
              id="invite-role"
              required
              disabled={loadingRoles || roles.length === 0}
              value={roleId}
              onChange={(e) => setRoleId(e.target.value)}
              className="w-full"
            >
              {roles.map((role) => (
                <option key={role.id} value={role.id}>
                  {role.name}
                </option>
              ))}
            </Select>
            {selectedRole?.description ? (
              <p className="text-xs text-[hsl(var(--dashboard-sidebar-muted))]">{selectedRole.description}</p>
            ) : null}
          </div>
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          <div className="flex gap-3 pt-2">
            <Button type="submit" disabled={loading || loadingRoles || !roleId}>
              {loading ? 'Sending…' : 'Send'}
            </Button>
            <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
              Cancel
            </Button>
          </div>
        </form>
      </div>
    </DismissibleOverlay>
  );
}
