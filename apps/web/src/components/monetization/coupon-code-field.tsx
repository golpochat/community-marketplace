'use client';

import { Input } from '@community-marketplace/ui';

interface CouponCodeFieldProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  id?: string;
}

/** Optional SKU coupon — never applies to card commission. */
export function CouponCodeField({
  value,
  onChange,
  disabled = false,
  id = 'coupon-code',
}: CouponCodeFieldProps) {
  return (
    <label className="block text-sm font-medium text-[hsl(var(--dashboard-main-fg))]" htmlFor={id}>
      Have a coupon?{' '}
      <span className="font-normal text-[hsl(var(--dashboard-sidebar-muted))]">(optional)</span>
      <Input
        id={id}
        type="text"
        autoComplete="off"
        spellCheck={false}
        disabled={disabled}
        value={value}
        onChange={(e) => onChange(e.target.value.toUpperCase())}
        placeholder="e.g. PILOT20"
        className="mt-1.5 uppercase tracking-wide"
      />
      <span className="mt-1 block text-xs font-normal text-[hsl(var(--dashboard-sidebar-muted))]">
        Optional — applied when you pay. Does not change the seller service fee on card sales.
      </span>
    </label>
  );
}

export function couponCodePayload(code: string): { couponCode: string } | Record<string, never> {
  const trimmed = code.trim();
  return trimmed.length >= 3 ? { couponCode: trimmed } : {};
}
