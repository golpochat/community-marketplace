import { describe, expect, it } from 'vitest';

import {
  formatDeliveryOptionLabel,
  formatDeliveryOptionList,
  formatDeliveryOptionPrice,
} from '@/lib/delivery-display';

describe('delivery option display', () => {
  it('does not print undefined for zone-only snapshots', () => {
    expect(formatDeliveryOptionLabel({ zone: 'COLLECTION', deliveryOptionId: 'c' })).toBe(
      'Collect from seller',
    );
    expect(
      formatDeliveryOptionLabel({
        zone: 'NATIONAL',
        deliveryOptionId: 'n',
        customPrice: 45,
      }),
    ).toBe('Nationwide delivery');
  });

  it('uses customPrice when price is missing', () => {
    expect(
      formatDeliveryOptionPrice({
        zone: 'NATIONAL',
        deliveryOptionId: 'n',
        customPrice: 45,
      }),
    ).toBe('€45.00');
  });

  it('formats admin review lists without undefined', () => {
    expect(
      formatDeliveryOptionList([
        { zone: 'COLLECTION', deliveryOptionId: 'c' },
        { zone: 'NATIONAL', deliveryOptionId: 'n', customPrice: 45 },
      ]),
    ).toBe('Collect from seller, Nationwide delivery (€45.00)');
  });
});
