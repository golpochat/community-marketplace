import type {
  Listing,
  ListingCondition,
  ListingDeliverySelection,
  ListingVehicleAttributes,
} from '@community-marketplace/types';
import { stripEmptyVehicleAttributes } from '@community-marketplace/validation';

import {
  buildVehicleDisplayTitle,
  normalizeIrishRegistration,
  toVehicleMonthYear,
  vehicleReadyToDriveAllowed,
} from '@community-marketplace/utils';

import type { VehicleFormData } from '@/components/seller/vehicle-listing-form';
import { resolveIrelandListingGeo } from '@/lib/ireland-locations';
import {
  VEHICLE_CONDITION_OPTIONS,
  buildVehicleListingTitle,
} from '@/lib/vehicle-catalog';

function parseOptionalInt(value: string): number | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const parsed = Number(trimmed);
  return Number.isNaN(parsed) ? undefined : Math.trunc(parsed);
}

function parseOptionalFloat(value: string): number | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const parsed = Number(trimmed);
  return Number.isNaN(parsed) ? undefined : parsed;
}

/** JSON attrs may arrive as numbers; form controls are always strings. */
function attrText(value: unknown): string {
  if (value == null) return '';
  return String(value);
}

function resolveConditionPayload(data: VehicleFormData): {
  condition: ListingCondition;
  conditionLabel?: string;
  conditionSet?: boolean;
} {
  const custom = data.customCondition.trim();
  if (custom) {
    return { condition: 'good', conditionLabel: custom };
  }
  if (data.condition) {
    const label = VEHICLE_CONDITION_OPTIONS.find((o) => o.value === data.condition)?.label;
    return {
      condition: data.condition,
      conditionLabel: label,
      conditionSet: true,
    };
  }
  return { condition: 'good' };
}

/** Keys the seller vehicle form owns end-to-end (clears must delete on update). */
const VEHICLE_FORM_ATTRIBUTE_KEYS = [
  'make',
  'model',
  'year',
  'yearText',
  'bodyType',
  'trim',
  'color',
  'engineSize',
  'engineSizeText',
  'fuelType',
  'transmission',
  'mileage',
  'mileageUnit',
  'chassis',
  'registration',
  'seats',
  'seatsText',
  'doors',
  'doorsText',
  'vin',
  'nctExpiry',
  'roadTaxExpiry',
  'readyToDrive',
  'suitableForTaxi',
  'owners',
  'auctionGrade',
  'isHybrid',
  'conditionLabel',
  'conditionSet',
] as const;

export function vehicleAttributesFromForm(
  data: VehicleFormData,
  options?: { forUpdate?: boolean },
): ListingVehicleAttributes {
  const yearParsed = parseOptionalInt(data.year);
  const mileage = parseOptionalFloat(data.mileage);
  const engineParsed = parseOptionalFloat(data.engineSize);
  const seatsParsed = parseOptionalInt(data.seats);
  const doorsParsed = parseOptionalInt(data.doors);
  const owners = parseOptionalInt(data.owners);

  const fuel = data.fuelType.trim();
  const isHybrid =
    fuel.toLowerCase().includes('hybrid') || fuel.toLowerCase().includes('electric');

  const conditionPayload = resolveConditionPayload(data);

  const raw: ListingVehicleAttributes = {
    make: data.make.trim() || undefined,
    model: data.model.trim() || undefined,
    year: yearParsed,
    yearText: !yearParsed && data.year.trim() ? data.year.trim() : undefined,
    bodyType: data.bodyType.trim() || undefined,
    trim: data.trim.trim() || undefined,
    color: data.color.trim() || undefined,
    engineSize: engineParsed,
    engineSizeText:
      !engineParsed && data.engineSize.trim() ? data.engineSize.trim() : undefined,
    fuelType: fuel || undefined,
    transmission: data.transmission.trim() || undefined,
    mileage,
    mileageUnit: mileage != null ? data.mileageUnit : undefined,
    chassis: data.chassis.trim() || undefined,
    registration: normalizeIrishRegistration(data.registration),
    seats: seatsParsed,
    seatsText: !seatsParsed && data.seats.trim() ? data.seats.trim() : undefined,
    doors: doorsParsed,
    doorsText: !doorsParsed && data.doors.trim() ? data.doors.trim() : undefined,
    vin: data.vin.trim() || undefined,
    nctExpiry: toVehicleMonthYear(data.nctExpiry) || undefined,
    roadTaxExpiry: toVehicleMonthYear(data.roadTaxExpiry) || undefined,
    readyToDrive:
      data.readyToDrive &&
      vehicleReadyToDriveAllowed(data.nctExpiry, data.roadTaxExpiry)
        ? true
        : undefined,
    suitableForTaxi: data.suitableForTaxi ? true : undefined,
    owners,
    auctionGrade: data.auctionGrade.trim() || undefined,
    isHybrid: isHybrid || undefined,
    conditionLabel: conditionPayload.conditionLabel,
    conditionSet: conditionPayload.conditionSet,
  };

  const compacted = stripEmptyVehicleAttributes(
    raw as Record<string, unknown>,
  ) as ListingVehicleAttributes;

  if (!options?.forUpdate) {
    return compacted;
  }

  // Explicit nulls so API merge can delete cleared form fields.
  const withClears: Record<string, unknown> = { ...compacted };
  for (const key of VEHICLE_FORM_ATTRIBUTE_KEYS) {
    if (!(key in withClears)) {
      withClears[key] = null;
    }
  }
  return withClears as ListingVehicleAttributes;
}

export function resolveListingCondition(
  data: VehicleFormData,
): ListingCondition {
  return resolveConditionPayload(data).condition;
}

export function buildVehicleDescription(
  data: VehicleFormData,
  attrs: ListingVehicleAttributes,
): string {
  const notes = data.sellerNotes.trim();
  if (notes.length >= 10) return notes;

  const yearDisplay = attrs.yearText ?? (attrs.year != null ? String(attrs.year) : '');
  const parts = [
    buildVehicleListingTitle(yearDisplay, attrs.make, attrs.model),
    attrs.mileage != null
      ? `${attrs.mileage.toLocaleString()} ${attrs.mileageUnit ?? 'km'}`
      : '',
    attrs.fuelType,
    attrs.transmission,
    attrs.bodyType,
    notes,
  ].filter(Boolean);

  const joined = parts.join(' · ');
  if (joined.length >= 10) return joined;
  return `${joined || 'Vehicle listing'}. Contact the seller for details.`;
}

export function buildVehicleListingCreatePayload(
  data: VehicleFormData,
  categoryId: string,
  deliverySelections: ListingDeliverySelection[],
) {
  const attrs = vehicleAttributesFromForm(data);
  const salePrice = Number(data.salePrice);
  const originalPrice = data.originalPrice.trim()
    ? Number(data.originalPrice)
    : undefined;
  const yearForTitle = attrs.year ?? (attrs.yearText ? Number(attrs.yearText) : undefined);
  const baseTitle =
    buildVehicleListingTitle(yearForTitle, attrs.make, attrs.model) ||
    [attrs.yearText, attrs.make, attrs.model].filter(Boolean).join(' ');

  return {
    title: buildVehicleDisplayTitle(yearForTitle, attrs.make, attrs.model, attrs) || baseTitle,
    description: buildVehicleDescription(data, attrs),
    price: salePrice,
    salePrice,
    originalPrice: originalPrice ?? null,
    currency: 'EUR' as const,
    categoryId,
    condition: resolveListingCondition(data),
    location: (() => {
      const geo = resolveIrelandListingGeo(data.location);
      if (!geo) {
        throw new Error('Select a county and town/area for the listing location.');
      }
      return {
        label: geo.label,
        latitude: geo.latitude,
        longitude: geo.longitude,
      };
    })(),
    deliverySelections: deliverySelections.map((s) => ({
      deliveryOptionId: s.deliveryOptionId,
      customLabel: s.customLabel,
      customPrice: s.customPrice,
    })),
    attributes: attrs,
    status: 'draft' as const,
    reserveWindowHours: data.reserveWindowHours,
    ...(data.storeId ? { storeId: data.storeId } : {}),
  };
}

export function buildVehicleListingUpdatePayload(
  data: VehicleFormData,
  categoryId: string,
  deliverySelections: ListingDeliverySelection[],
  includeDelivery: boolean,
  includePricing: boolean,
  includeTitle = true,
) {
  const payload = buildVehicleListingCreatePayload(
    data,
    categoryId,
    deliverySelections,
  );
  const { status: _status, ...rest } = payload;
  const result: Record<string, unknown> = {
    ...rest,
    // Full form replace semantics for vehicle attrs (incl. clears).
    attributes: vehicleAttributesFromForm(data, { forUpdate: true }),
  };
  if (!includeDelivery) {
    delete result.deliverySelections;
  }
  if (!includePricing) {
    delete result.price;
    delete result.salePrice;
    delete result.originalPrice;
  }
  if (!includeTitle) {
    delete result.title;
  }
  return result;
}

export function vehicleFormDataFromListing(
  listing: Listing,
  pricing: { salePrice: string; originalPrice: string },
): Partial<VehicleFormData> {
  const attrs = listing.attributes ?? {};
  const yearValue =
    attrs.year != null ? String(attrs.year) : (attrs.yearText ?? '');

  let condition: VehicleFormData['condition'] = '';
  let customCondition = '';
  if (attrs.conditionLabel?.trim()) {
    const matched = VEHICLE_CONDITION_OPTIONS.find(
      (o) => o.label === attrs.conditionLabel,
    );
    if (matched && attrs.conditionSet) {
      condition = matched.value;
    } else {
      customCondition = attrs.conditionLabel;
    }
  } else if (attrs.conditionSet && listing.condition) {
    condition = listing.condition;
  }

  return {
    categoryId: listing.categoryId,
    storeId: listing.storeId ?? listing.store?.id,
    location: listing.location.label,
    make: attrText(attrs.make),
    model: attrText(attrs.model),
    year: attrText(yearValue),
    bodyType: attrText(attrs.bodyType),
    trim: attrText(attrs.trim),
    color: attrText(attrs.color),
    engineSize:
      attrs.engineSize != null
        ? String(attrs.engineSize)
        : attrText(attrs.engineSizeText),
    fuelType: attrText(attrs.fuelType),
    transmission: attrText(attrs.transmission),
    mileage: attrs.mileage != null ? String(attrs.mileage) : '',
    mileageUnit: attrs.mileageUnit === 'mi' ? 'mi' : 'km',
    chassis: attrText(attrs.chassis),
    registration: attrText(attrs.registration),
    seats:
      attrs.seats != null ? String(attrs.seats) : attrText(attrs.seatsText),
    doors:
      attrs.doors != null ? String(attrs.doors) : attrText(attrs.doorsText),
    vin: attrText(attrs.vin).toUpperCase(),
    nctExpiry: toVehicleMonthYear(attrText(attrs.nctExpiry) || undefined),
    roadTaxExpiry: toVehicleMonthYear(
      attrText(attrs.roadTaxExpiry) || undefined,
    ),
    readyToDrive:
      attrs.readyToDrive === true &&
      vehicleReadyToDriveAllowed(
        toVehicleMonthYear(attrText(attrs.nctExpiry) || undefined),
        toVehicleMonthYear(attrText(attrs.roadTaxExpiry) || undefined),
      ),
    suitableForTaxi: attrs.suitableForTaxi === true,
    owners: attrs.owners != null ? String(attrs.owners) : '',
    auctionGrade: attrText(attrs.auctionGrade),
    condition,
    customCondition,
    sellerNotes: listing.description,
    salePrice: pricing.salePrice,
    originalPrice: pricing.originalPrice,
    reserveWindowHours:
      listing.reserveWindowHours === 4 ||
      listing.reserveWindowHours === 12 ||
      listing.reserveWindowHours === 24
        ? listing.reserveWindowHours
        : 12,
    images: [],
  };
}
