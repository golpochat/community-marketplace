'use client';

import { useEffect, useState } from 'react';

import type { RbacRole, UserProfile } from '@community-marketplace/types';
import { isPrivilegedSystemRole } from '@community-marketplace/types';
import { useAppFeedback } from '@community-marketplace/ui';
import { Card } from '@community-marketplace/ui-dashboard';

import { LoadingState } from '@/components/LoadingState';
import { ConfirmDialog } from '@/components/admin/seller-verification/confirm-dialog';
import { ChangePasswordPanel } from '@/components/profile/change-password-panel';
import { EmailChangePanel } from '@/components/profile/email-change-panel';
import { PhoneChangePanel } from '@/components/seller/profile/phone-change-panel';
import { userService } from '@/services/user.service';
import { useAuthStore } from '@/store/auth.store';

function isStaffRole(role?: RbacRole | string): boolean {
  return role !== undefined && (role === 'SUPER_ADMIN' || isPrivilegedSystemRole(role));
}

export interface ProfileCredentialsSettingsProps {
  profile: UserProfile | null;
  onSaved?: () => void;
  emailVerified: boolean;
  phoneVerified: boolean;
  emailNote?: string | null;
  onOpenVerification?: () => void;
}

export function ProfileCredentialsSettings({
  profile: initialProfile,
  onSaved,
  emailVerified,
  phoneVerified,
  emailNote,
  onOpenVerification,
}: ProfileCredentialsSettingsProps) {
  const feedback = useAppFeedback();
  const [profile, setProfile] = useState<UserProfile | null>(initialProfile);
  const [deactivating, setDeactivating] = useState(false);
  const [showDeactivateConfirm, setShowDeactivateConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setProfile(initialProfile);
  }, [initialProfile]);

  async function handleDeactivate() {
    setDeactivating(true);
    setError(null);
    try {
      const result = await userService.requestAccountDeactivation();
      feedback.info('Deactivation requested', result.message);
      setShowDeactivateConfirm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to request deactivation');
    } finally {
      setDeactivating(false);
    }
  }

  if (!profile) {
    return <LoadingState />;
  }

  const staff = isStaffRole(profile.role);

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {error && <p className="text-sm text-destructive lg:col-span-2">{error}</p>}

      <Card title="Login & contact">
        <p className="mb-4 text-sm text-[hsl(var(--dashboard-sidebar-muted))]">
          Private account details used to sign in and receive notifications.
        </p>
        <div className="space-y-4">
          <EmailChangePanel
            currentEmail={profile.email}
            emailVerified={emailVerified}
            note={emailNote}
            onEmailUpdated={(email) => {
              setProfile((current) => (current ? { ...current, email } : current));
              useAuthStore.getState().updateUser({ email });
              onSaved?.();
            }}
          />

          <PhoneChangePanel
            currentPhone={profile.phone ?? ''}
            phoneVerified={phoneVerified}
            onOpenVerification={onOpenVerification}
            onPhoneUpdated={(phone) => {
              setProfile((current) => (current ? { ...current, phone } : current));
              feedback.success('Phone number updated');
              onSaved?.();
            }}
          />
        </div>
      </Card>

      {staff ? (
        <Card title="Security">
          <div className="space-y-6">
            <div>
              <h4 className="text-sm font-medium text-[hsl(var(--dashboard-main-fg))]">Password</h4>
              <div className="mt-4">
                <ChangePasswordPanel
                  onSuccess={(text) => {
                    setError(null);
                    feedback.success('Password updated', text);
                  }}
                  onError={(text) => {
                    setError(text);
                  }}
                />
              </div>
            </div>
            <div className="border-t border-[hsl(var(--dashboard-sidebar-border))] pt-6">
              <h4 className="text-sm font-medium text-[hsl(var(--dashboard-main-fg))]">Platform account</h4>
              <p className="mt-1 text-sm text-[hsl(var(--dashboard-sidebar-muted))]">
                {profile.role === 'SUPER_ADMIN'
                  ? 'Super Admin accounts manage the platform and cannot be self-deactivated. To step down, assign another Super Admin first, then have them revoke your role under User management.'
                  : 'Admin accounts cannot be self-deactivated from this page. Ask a Super Admin to revoke your admin role under User management if you no longer need platform access.'}
              </p>
            </div>
          </div>
        </Card>
      ) : (
        <div className="space-y-6">
          <Card title="Password">
            <ChangePasswordPanel
              onSuccess={(text) => {
                setError(null);
                feedback.success('Password updated', text);
              }}
              onError={(text) => {
                setError(text);
              }}
            />
          </Card>

          <Card title="Deactivate account">
            <p className="text-sm text-[hsl(var(--dashboard-sidebar-muted))]">
              Deactivation schedules your account for closure. This is not immediate permanent
              deletion — support will process your request within 30 days.
            </p>
            <button
              type="button"
              onClick={() => setShowDeactivateConfirm(true)}
              disabled={deactivating}
              className="mt-4 rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-destructive hover:bg-destructive/10 disabled:opacity-50"
            >
              {deactivating ? 'Submitting…' : 'Request account deactivation'}
            </button>
          </Card>
        </div>
      )}

      <ConfirmDialog
        open={showDeactivateConfirm}
        title="Request account deactivation?"
        message="Your account will be scheduled for closure. Support will process your request within 30 days. This is not immediate permanent deletion."
        confirmLabel="Request deactivation"
        tone="danger"
        loading={deactivating}
        onConfirm={() => void handleDeactivate()}
        onCancel={() => {
          if (!deactivating) setShowDeactivateConfirm(false);
        }}
      />
    </div>
  );
}
