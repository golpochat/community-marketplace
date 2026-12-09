import { BadRequestException } from '@nestjs/common';
import type { ListingStatus, PrismaClient } from '@prisma/client';

import {
  decideVehicleRegistration,
  normalizeIrishRegistration,
  normalizeVehicleVin,
  parseVehicleAttributes,
  type RegistrationDecision,
  type RegistrationHistoryRow,
} from '@community-marketplace/utils';

const SAME_SELLER_HELD_STATUSES: ListingStatus[] = [
  'draft',
  'pending_review',
  'active',
  'paused',
  'reserved',
  'flagged',
  'under_investigation',
  'expired',
];

const OCCUPIED_LISTING_STATUSES: ListingStatus[] = [
  'draft',
  'pending_review',
  'active',
  'paused',
  'flagged',
  'under_investigation',
];

export async function assertVehicleUnitAvailable(
  prisma: PrismaClient,
  sellerId: string,
  attributes: unknown,
  excludeListingId?: string,
): Promise<void> {
  const attrs = parseVehicleAttributes(attributes);
  const vin = normalizeVehicleVin(attrs?.vin);
  if (!vin) return;

  const candidates = await prisma.listing.findMany({
    where: {
      sellerId,
      status: { in: OCCUPIED_LISTING_STATUSES },
      ...(excludeListingId ? { id: { not: excludeListingId } } : {}),
    },
    select: { id: true, title: true, attributes: true },
    orderBy: { updatedAt: 'desc' },
    take: 200,
  });

  const conflict = candidates.find((row) => {
    const other = parseVehicleAttributes(row.attributes);
    return normalizeVehicleVin(other?.vin) === vin;
  });

  if (conflict) {
    throw new BadRequestException(
      `This VIN is already on your listing "${conflict.title}". Each vehicle needs its own listing.`,
    );
  }
}

function historyRow(row: {
  id: string;
  sellerId: string;
  status: string;
  title: string;
  attributes: unknown;
  endedAt: Date | null;
}): RegistrationHistoryRow {
  const attrs = parseVehicleAttributes(row.attributes);
  return {
    id: row.id,
    sellerId: row.sellerId,
    status: row.status,
    title: row.title,
    registration: normalizeIrishRegistration(attrs?.registration),
    mileage: attrs?.mileage,
    make: attrs?.make,
    model: attrs?.model,
    year: attrs?.year != null ? String(attrs.year) : attrs?.yearText,
    closedAt: row.endedAt?.toISOString() ?? null,
  };
}

export async function assessVehicleRegistration(
  prisma: PrismaClient,
  sellerId: string,
  attributes: unknown,
  excludeListingId?: string,
): Promise<RegistrationDecision> {
  const attrs = parseVehicleAttributes(attributes);
  const rawRegistration = attrs?.registration?.trim();
  if (rawRegistration && !normalizeIrishRegistration(rawRegistration)) {
    throw new BadRequestException(
      'Enter the Irish registration as it appears on the plate, such as 201-D-35027.',
    );
  }

  const registration = normalizeIrishRegistration(rawRegistration);
  const year = attrs?.year != null ? String(attrs.year) : attrs?.yearText;
  const exclude = excludeListingId ? { id: { not: excludeListingId } } : {};

  const rows = registration
    ? await prisma.listing.findMany({
        where: {
          ...exclude,
          attributes: { path: ['registration'], equals: registration },
        },
        select: {
          id: true,
          sellerId: true,
          status: true,
          title: true,
          attributes: true,
          endedAt: true,
        },
        take: 50,
      })
    : attrs?.make && attrs.model
      ? await prisma.listing.findMany({
          where: {
            sellerId,
            ...exclude,
            status: { in: [...SAME_SELLER_HELD_STATUSES] },
          },
          select: {
            id: true,
            sellerId: true,
            status: true,
            title: true,
            attributes: true,
            endedAt: true,
          },
          orderBy: { updatedAt: 'desc' },
          take: 50,
        })
      : [];

  return decideVehicleRegistration({
    listingId: excludeListingId,
    sellerId,
    registration,
    mileage: attrs?.mileage,
    make: attrs?.make,
    model: attrs?.model,
    year,
    others: rows.map(historyRow),
  });
}

export async function assertSellerRegistrationAvailable(
  prisma: PrismaClient,
  sellerId: string,
  attributes: unknown,
  excludeListingId?: string,
): Promise<void> {
  const decision = await assessVehicleRegistration(
    prisma,
    sellerId,
    attributes,
    excludeListingId,
  );
  if (decision.blockMessage) {
    throw new BadRequestException(decision.blockMessage);
  }
}
