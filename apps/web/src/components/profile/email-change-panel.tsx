'use client';

import { useState } from 'react';

import { Button, Input, Label, useAppFeedback } from '@community-marketplace/ui';
import { normalizeEmail } from '@community-marketplace/validation';

import { ContactVerifiedBadge } from '@/components/trust/contact-verified-badge';
import { userService } from '@/services/user.service';

interface EmailChangePanelProps {
  currentEmail: string;
  emailVerified: boolean;
  note?: string | null;
  onEmailUpdated: (email: string) => void;
}

type Step = 'idle' | 'otp';

export function EmailChangePanel({
  currentEmail,
  emailVerified,
  note,
  onEmailUpdated,
}: EmailChangePanelProps) {
  const feedback = useAppFeedback();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>('idle');
  const [newEmail, setNewEmail] = useState('');
  const [normalizedEmail, setNormalizedEmail] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [devOtpCode, setDevOtpCode] = useState<string | null>(null);

  function resetFlow() {
    setOpen(false);
    setStep('idle');
    setNewEmail('');
    setNormalizedEmail('');
    setCode('');
    setError(null);
    setDevOtpCode(null);
  }

  async function handleSendOtp() {
    setError(null);
    const normalized = normalizeEmail(newEmail.trim());
    if (!normalized || !normalized.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }

    setLoading(true);
    try {
      const result = await userService.sendEmailChangeOtp(normalized);
      setNormalizedEmail(normalized);
      setDevOtpCode(result.devCode ?? null);
      setStep('otp');
      feedback.info('Verification code sent', result.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send verification code');
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp() {
    setError(null);
    setLoading(true);
    try {
      const updated = await userService.verifyEmailChange(normalizedEmail, code);
      onEmailUpdated(updated.email ?? normalizedEmail);
      feedback.success('Email address updated');
      resetFlow();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <Label htmlFor="profile-email">Email</Label>
      <Input
        id="profile-email"
        type="email"
        value={currentEmail}
        readOnly
        disabled
        className="bg-muted/50 text-muted-foreground"
      />
      {note ? (
        <p className="mt-1 text-xs text-[hsl(var(--dashboard-sidebar-muted))]">{note}</p>
      ) : null}
      <div className="mt-2">
        <ContactVerifiedBadge verified={emailVerified} label="Email" />
      </div>

      {!open ? (
        <button
          type="button"
          onClick={() => {
            setOpen(true);
            setError(null);
          }}
          className="mt-2 text-xs font-medium text-[hsl(var(--dashboard-accent))] hover:underline"
        >
          Change email
        </button>
      ) : (
        <div className="mt-3 rounded-lg border border-[hsl(var(--dashboard-sidebar-border))] bg-[hsl(var(--dashboard-sidebar-active)/0.35)] p-4">
          <p className="text-sm text-[hsl(var(--dashboard-main-fg))]">
            Enter a new email that is not already registered. We&apos;ll send a verification code
            before switching your login email.
          </p>

          {error && <p className="mt-2 text-sm text-destructive">{error}</p>}

          {step === 'idle' ? (
            <div className="mt-3 space-y-3">
              <div>
                <Label htmlFor="profile-new-email">New email</Label>
                <Input
                  id="profile-new-email"
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void handleSendOtp();
                    }
                  }}
                  placeholder="you@example.com"
                  autoComplete="email"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="button" size="sm" disabled={loading} onClick={() => void handleSendOtp()}>
                  {loading ? 'Sending…' : 'Send verification code'}
                </Button>
                <Button type="button" size="sm" variant="ghost" onClick={resetFlow}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <div className="mt-3 space-y-3">
              <p className="text-xs text-[hsl(var(--dashboard-sidebar-muted))]">
                Code sent to {normalizedEmail}. Check that inbox (and spam) for a 6-digit code.
              </p>
              {devOtpCode ? (
                <div
                  role="status"
                  className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-950"
                >
                  <p>Development stub: email was not delivered. Use this code:</p>
                  <p
                    className="mt-2 font-mono text-lg font-semibold tracking-[0.2em] text-amber-950"
                    aria-label={`Verification code ${devOtpCode.split('').join(' ')}`}
                  >
                    {devOtpCode}
                  </p>
                </div>
              ) : null}
              <div>
                <Label htmlFor="profile-email-otp">Verification code</Label>
                <Input
                  id="profile-email-otp"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && code.length === 6) {
                      e.preventDefault();
                      void handleVerifyOtp();
                    }
                  }}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="6-digit code"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  disabled={loading || code.length !== 6}
                  onClick={() => void handleVerifyOtp()}
                >
                  {loading ? 'Verifying…' : 'Verify and update'}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setStep('idle');
                    setCode('');
                    setDevOtpCode(null);
                    setError(null);
                  }}
                >
                  Use a different email
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
