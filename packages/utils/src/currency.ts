import { DEFAULT_CURRENCY } from '@community-marketplace/config/constants';
import { PLATFORM_LOCALE } from '@community-marketplace/config/platform';

export function formatCurrency(
  amount: number,
  currency = DEFAULT_CURRENCY,
  locale = PLATFORM_LOCALE,
): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
  }).format(amount);
}

export function formatNumber(value: number, locale = PLATFORM_LOCALE): string {
  return new Intl.NumberFormat(locale).format(value);
}

export function formatPercent(value: number, locale = PLATFORM_LOCALE, digits = 1): string {
  return new Intl.NumberFormat(locale, {
    style: 'percent',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

/** Human-readable byte size for ops dashboards (approx, not billing-grade). */
export function formatBytes(bytes: number, locale = PLATFORM_LOCALE): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'] as const;
  let value = bytes;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }
  const digits = unitIndex === 0 ? 0 : value >= 10 ? 1 : 2;
  return `${new Intl.NumberFormat(locale, {
    maximumFractionDigits: digits,
    minimumFractionDigits: 0,
  }).format(value)} ${units[unitIndex]}`;
}
