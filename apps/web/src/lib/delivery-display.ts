import type { DeliveryZone, ListingDeliverySelection } from '@community-marketplace/types';
import {
  deliverySectionTitle,
  sanitizeDeliveryOptionsForDisplay,
} from '@community-marketplace/utils';
import { formatCurrency } from '@community-marketplace/utils';

const ZONE_LABELS: Record<DeliveryZone, string> = {
  COLLECTION: 'Collect from seller',
  LOCAL: 'Local delivery',
  NATIONAL: 'Nationwide delivery',
  CUSTOM: 'Custom delivery',
};

function resolvedPrice(option: ListingDeliverySelection): number | undefined {
  return option.price ?? option.customPrice;
}

export function formatDeliveryOptionPrice(option: ListingDeliverySelection): string | null {
  if (option.zone === 'COLLECTION') return null;
  const amount = resolvedPrice(option);
  if (amount == null || amount <= 0) return 'Free';
  return formatCurrency(amount, 'EUR');
}

export function formatDeliveryOptionLabel(option: ListingDeliverySelection): string {
  const named = option.label?.trim() || option.customLabel?.trim();
  if (named) return named;
  if (option.zone && ZONE_LABELS[option.zone]) return ZONE_LABELS[option.zone];
  return 'Delivery';
}

export function formatDeliveryOptionSummary(option: ListingDeliverySelection): string {
  const label = formatDeliveryOptionLabel(option);
  const priceLabel = formatDeliveryOptionPrice(option);
  return priceLabel ? `${label} (${priceLabel})` : label;
}

export function formatDeliveryOptionList(options?: ListingDeliverySelection[] | null): string {
  if (!options?.length) return '—';
  return options.map(formatDeliveryOptionSummary).join(', ');
}

export { deliverySectionTitle, sanitizeDeliveryOptionsForDisplay };
