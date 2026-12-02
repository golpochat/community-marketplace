import type { ListingVehicleAttributes } from '@community-marketplace/types';

export function hasVehicleAttributeValue(value: unknown): boolean {
  if (value === null || value === undefined || value === '') return false;
  if (typeof value === 'number' && Number.isNaN(value)) return false;
  return true;
}

export function compactVehicleAttributes(
  attrs: ListingVehicleAttributes,
): ListingVehicleAttributes {
  const out: ListingVehicleAttributes = {};
  for (const [key, value] of Object.entries(attrs) as Array<
    [keyof ListingVehicleAttributes, ListingVehicleAttributes[keyof ListingVehicleAttributes]]
  >) {
    if (hasVehicleAttributeValue(value)) {
      (out as Record<string, unknown>)[key] = value;
    }
  }
  return out;
}

export function formatEngineSizeLitres(size?: number): string | undefined {
  if (size == null) return undefined;
  return `${size.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} L`;
}

const VEHICLE_DATE_LOCALE = 'en-IE';
const VEHICLE_MONTH_RE = /^(\d{4})-(\d{2})(?:-\d{2})?$/;

/** Normalize NCT / road-tax values to YYYY-MM (accepts legacy YYYY-MM-DD). */
export function toVehicleMonthYear(value?: string): string {
  const trimmed = value?.trim() ?? '';
  if (!trimmed) return '';
  const match = VEHICLE_MONTH_RE.exec(trimmed);
  if (!match) return trimmed;
  return `${match[1]}-${match[2]}`;
}

/** Display NCT / road-tax as month + year (e.g. Dec 2027). */
export function formatVehicleDate(iso?: string): string | undefined {
  if (!iso?.trim()) return undefined;
  const monthYear = toVehicleMonthYear(iso);
  const match = VEHICLE_MONTH_RE.exec(monthYear);
  if (!match) return iso;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, 1));
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString(VEHICLE_DATE_LOCALE, {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}
