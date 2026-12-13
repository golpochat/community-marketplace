/** Same seller still has this car on an open or lapsed listing. */
const SAME_SELLER_HELD = new Set([
  'draft',
  'pending_review',
  'active',
  'paused',
  'reserved',
  'flagged',
  'under_investigation',
  'expired',
]);

/** Another seller currently offering this registration. */
const OTHER_SELLER_OPEN = new Set([
  'pending_review',
  'active',
  'paused',
  'reserved',
  'flagged',
  'under_investigation',
]);

const CLOSED_SALE = new Set(['sold', 'ended']);

const RAPID_RELIST_MS = 14 * 24 * 60 * 60 * 1000;
const LOOKALIKE_MILEAGE_KM = 500;

export interface RegistrationHistoryRow {
  id: string;
  sellerId: string;
  status: string;
  title: string;
  registration?: string;
  mileage?: number;
  make?: string;
  model?: string;
  year?: string;
  closedAt?: string | null;
}

export interface RegistrationDecision {
  blockMessage?: string;
  reviewReason?: string;
  flag: boolean;
}

/**
 * Irish registration, stored as `201-D-35027` or `ZV-12345`.
 * Empty and unrecognised values return undefined.
 */
export function normalizeIrishRegistration(value?: string | null): string | undefined {
  if (!value) return undefined;
  const compact = value.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!compact) return undefined;

  const zv = /^ZV(\d{1,6})$/.exec(compact);
  if (zv?.[1]) return `ZV-${zv[1]}`;

  const standard = /^(\d{2,3})([A-Z]{1,2})(\d{1,6})$/.exec(compact);
  const year = standard?.[1];
  const county = standard?.[2];
  const serial = standard?.[3];
  if (!year || !county || !serial) return undefined;
  if (year.length === 3 && year[2] !== '1' && year[2] !== '2') return undefined;
  return `${year}-${county}-${serial}`;
}

function closedTime(row: RegistrationHistoryRow): number {
  const parsed = row.closedAt ? Date.parse(row.closedAt) : Number.NaN;
  return Number.isNaN(parsed) ? 0 : parsed;
}

function latest(rows: RegistrationHistoryRow[]): RegistrationHistoryRow | undefined {
  return [...rows].sort((a, b) => closedTime(b) - closedTime(a))[0];
}

function mileageDropped(next?: number, previous?: number): boolean {
  return next != null && previous != null && next < previous;
}

function sameMileage(next?: number, previous?: number): boolean {
  return next != null && previous != null && next === previous;
}

/**
 * One Irish registration is one car.
 * A second open listing by the same seller is refused.
 * A later sale is allowed after the previous listing is sold or ended.
 */
export function decideVehicleRegistration(input: {
  listingId?: string;
  sellerId: string;
  registration?: string;
  mileage?: number;
  make?: string;
  model?: string;
  year?: string;
  others: RegistrationHistoryRow[];
  now?: Date;
}): RegistrationDecision {
  const now = input.now ?? new Date();
  const registration = normalizeIrishRegistration(input.registration);
  const others = input.others.filter((row) => row.id !== input.listingId);

  if (registration) {
    const samePlate = others.filter(
      (row) => normalizeIrishRegistration(row.registration) === registration,
    );
    const ownOpen = samePlate.find(
      (row) => row.sellerId === input.sellerId && SAME_SELLER_HELD.has(row.status),
    );
    if (ownOpen) {
      return {
        flag: false,
        blockMessage: `This registration is already on your listing "${ownOpen.title}". Edit or withdraw that listing.`,
      };
    }

    const otherOpen = samePlate.find(
      (row) => row.sellerId !== input.sellerId && OTHER_SELLER_OPEN.has(row.status),
    );
    if (otherOpen) {
      return {
        flag: true,
        reviewReason: `Registration ${registration} is already listed by another seller. That listing stays up until an admin decides.`,
      };
    }

    const ownClosed = latest(
      samePlate.filter(
        (row) => row.sellerId === input.sellerId && CLOSED_SALE.has(row.status),
      ),
    );
    if (ownClosed) {
      const closedAt = ownClosed.closedAt ? new Date(ownClosed.closedAt) : null;
      const rapid =
        closedAt != null && now.getTime() - closedAt.getTime() <= RAPID_RELIST_MS;
      const intervening = samePlate.some((row) => {
        if (row.sellerId === input.sellerId || !CLOSED_SALE.has(row.status) || !row.closedAt) {
          return false;
        }
        if (!closedAt) return false;
        return new Date(row.closedAt).getTime() > closedAt.getTime();
      });
      if (rapid && sameMileage(input.mileage, ownClosed.mileage) && !intervening) {
        return {
          flag: true,
          reviewReason: `You sold ${registration} recently with the same mileage. Reopen that listing if the sale fell through.`,
        };
      }
      if (mileageDropped(input.mileage, ownClosed.mileage)) {
        return {
          flag: true,
          reviewReason: `Registration ${registration} was sold by you with a higher mileage.`,
        };
      }
      return {
        flag: false,
        reviewReason: `Registration ${registration} was already sold by you. This is a later sale of the same car.`,
      };
    }

    const otherClosed = latest(
      samePlate.filter(
        (row) => row.sellerId !== input.sellerId && CLOSED_SALE.has(row.status),
      ),
    );
    if (otherClosed) {
      const closedAt = otherClosed.closedAt ? new Date(otherClosed.closedAt) : null;
      const rapidSame =
        closedAt != null &&
        now.getTime() - closedAt.getTime() <= RAPID_RELIST_MS &&
        sameMileage(input.mileage, otherClosed.mileage);
      if (mileageDropped(input.mileage, otherClosed.mileage) || rapidSame) {
        return {
          flag: true,
          reviewReason: mileageDropped(input.mileage, otherClosed.mileage)
            ? `Registration ${registration} was sold with a higher mileage.`
            : `Registration ${registration} was sold a few days ago with the same mileage.`,
        };
      }
      return {
        flag: false,
        reviewReason: `Registration ${registration} was sold before. This is a later sale of the same car.`,
      };
    }

    return { flag: false };
  }

  const make = input.make?.trim().toLowerCase();
  const model = input.model?.trim().toLowerCase();
  const year = input.year?.trim();
  if (!make || !model || !year) return { flag: false };

  const lookalike = others.find((row) => {
    if (row.sellerId !== input.sellerId || !SAME_SELLER_HELD.has(row.status)) return false;
    if (row.make?.trim().toLowerCase() !== make) return false;
    if (row.model?.trim().toLowerCase() !== model) return false;
    if (row.year?.trim() !== year) return false;
    if (input.mileage == null || row.mileage == null) return true;
    return Math.abs(input.mileage - row.mileage) <= LOOKALIKE_MILEAGE_KM;
  });
  if (!lookalike) return { flag: false };

  const alreadyListed = new Set([
    'active',
    'paused',
    'reserved',
    'pending_review',
    'flagged',
    'under_investigation',
  ]);
  if (alreadyListed.has(lookalike.status)) {
    return {
      flag: false,
      blockMessage: `You already have this vehicle listed as "${lookalike.title}". Open that listing from My listings — do not create a second copy.`,
    };
  }

  return {
    flag: true,
    reviewReason: `This matches your listing "${lookalike.title}" and has no registration number. Add the number from the plate so we can tell the cars apart.`,
  };
}
