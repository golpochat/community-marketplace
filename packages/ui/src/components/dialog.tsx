'use client';

import * as React from 'react';

import { cn } from '../lib/utils';
import { Button } from './button';

interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm?: () => void;
  variant?: 'default' | 'destructive';
  /** When false, the parent closes the dialog after async work completes. */
  closeOnConfirm?: boolean;
  confirmLoading?: boolean;
  confirmDisabled?: boolean;
  /** Replaces the default cancel/confirm footer when provided. */
  footer?: React.ReactNode;
  /** Renders above standard modals (nested confirmations). */
  elevated?: boolean;
}

export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  onConfirm,
  variant = 'default',
  closeOnConfirm = true,
  confirmLoading = false,
  confirmDisabled = false,
  footer,
  elevated = false,
}: DialogProps) {
  const titleId = React.useId();
  const layerClass = elevated ? 'z-[80]' : 'z-[60]';

  React.useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      const active = document.activeElement;
      if (active instanceof HTMLElement) active.blur();
      onOpenChange(false);
    };

    document.addEventListener('keydown', onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onOpenChange]);

  if (!open) return null;

  return (
    <div className={cn('fixed inset-0 flex items-center justify-center p-4', layerClass)}>
      <button
        type="button"
        className="absolute inset-0 bg-black/50 backdrop-blur-[2px] transition-opacity duration-200"
        aria-label="Close dialog"
        onClick={() => {
          const active = document.activeElement;
          if (active instanceof HTMLElement) active.blur();
          onOpenChange(false);
        }}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cn(
          'relative z-10 w-full max-w-lg rounded-xl border border-border bg-card p-6 shadow-lg',
          'animate-in fade-in zoom-in-95 duration-200',
        )}
        onMouseDown={(event) => {
          const target = event.target as HTMLElement | null;
          if (!target) return;
          if (target.closest('select, input, textarea, button, a, label, [role="button"]')) {
            return;
          }
          const active = document.activeElement;
          if (active instanceof HTMLElement) active.blur();
        }}
      >
        <h2 id={titleId} className="text-lg font-semibold text-foreground">
          {title}
        </h2>
        {description && <p className="mt-2 text-sm text-muted-foreground">{description}</p>}
        {children && <div className="mt-4">{children}</div>}
        {footer ?? (
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={confirmLoading}
            >
              {cancelLabel}
            </Button>
            {onConfirm && (
              <Button
                type="button"
                variant={variant === 'destructive' ? 'destructive' : 'default'}
                disabled={confirmLoading || confirmDisabled}
                onClick={() => {
                  onConfirm();
                  if (closeOnConfirm) onOpenChange(false);
                }}
              >
                {confirmLabel}
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
