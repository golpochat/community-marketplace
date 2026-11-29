import { BadRequestException } from '@nestjs/common';

export type CheckoutDeliveryResolution = {
  itemAmount: number;
  deliveryAmount: number;
  totalAmount: number;
  deliveryOptionId: string | null;
  deliveryLabel: string | null;
};

type ListingDeliveryRow = {
  deliveryOptionId: string;
  customLabel: string | null;
  customPrice: { toString(): string } | null;
  deliveryOption: {
    label: string;
    zone: string;
    defaultPrice: { toString(): string } | null;
    isActive: boolean;
  };
};

type PrismaDeliveryClient = {
  listingDeliveryOption: {
    findMany: (args: {
      where: { listingId: string };
      include: { deliveryOption: true };
      orderBy: { createdAt: 'asc' };
    }) => Promise<ListingDeliveryRow[]>;
  };
};

function resolveOptionPrice(row: ListingDeliveryRow): number {
  if (row.customPrice != null) return Number(row.customPrice);
  if (row.deliveryOption.defaultPrice != null) {
    return Number(row.deliveryOption.defaultPrice);
  }
  return 0;
}

function resolveOptionLabel(row: ListingDeliveryRow): string {
  return row.customLabel?.trim() || row.deliveryOption.label;
}

/**
 * Resolve item + delivery amounts for checkout.
 * Platform fee should be calculated on `itemAmount` only.
 * When the listing has delivery options, the buyer must pick one
 * (auto-selected when there is exactly one option).
 */
export async function resolveCheckoutDelivery(params: {
  prisma: PrismaDeliveryClient;
  listingId: string;
  itemAmount: number;
  deliveryOptionId?: string | null;
}): Promise<CheckoutDeliveryResolution> {
  const itemAmount = Number(params.itemAmount);
  if (!Number.isFinite(itemAmount) || itemAmount <= 0) {
    throw new BadRequestException('Listing price is invalid');
  }

  const options = await params.prisma.listingDeliveryOption.findMany({
    where: { listingId: params.listingId },
    include: { deliveryOption: true },
    orderBy: { createdAt: 'asc' },
  });

  const active = options.filter((row) => row.deliveryOption.isActive);
  if (active.length === 0) {
    return {
      itemAmount,
      deliveryAmount: 0,
      totalAmount: itemAmount,
      deliveryOptionId: null,
      deliveryLabel: null,
    };
  }

  let selected: ListingDeliveryRow;
  if (params.deliveryOptionId) {
    const match = active.find((row) => row.deliveryOptionId === params.deliveryOptionId);
    if (!match) {
      throw new BadRequestException(
        'That delivery option is not available on this listing. Pick collection or delivery again.',
      );
    }
    selected = match;
  } else if (active.length === 1) {
    selected = active[0]!;
  } else {
    throw new BadRequestException(
      'Select collection or a delivery option before paying by card.',
    );
  }

  const deliveryAmount = Math.max(0, resolveOptionPrice(selected));
  const deliveryLabel = resolveOptionLabel(selected);

  return {
    itemAmount,
    deliveryAmount,
    totalAmount: itemAmount + deliveryAmount,
    deliveryOptionId: selected.deliveryOptionId,
    deliveryLabel,
  };
}
