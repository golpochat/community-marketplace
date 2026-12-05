import { Injectable } from '@nestjs/common';

import { PLATFORM_TIMEZONE } from '@community-marketplace/config';

import { PrismaService } from '../../../database/prisma.service';
import { RedisCacheService } from '../../../libs/redis-cache.service';

export interface CommunityPublicStats {
  memberCount: number;
  activeListings: number;
  soldToday: number;
  newListingsToday: number;
  verifiedSellers: number;
}

function zonedParts(
  date: Date,
  timeZone: string,
): {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
} {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value ?? 0);

  return {
    year: get('year'),
    month: get('month'),
    day: get('day'),
    hour: get('hour'),
    minute: get('minute'),
    second: get('second'),
  };
}

/** UTC instant for YYYY-MM-DD 00:00:00 in the given IANA timezone. */
function startOfDayInTimeZone(timeZone: string, now = new Date()): Date {
  const local = zonedParts(now, timeZone);
  const asUtc = Date.UTC(local.year, local.month - 1, local.day, 0, 0, 0);
  const mirrored = zonedParts(new Date(asUtc), timeZone);
  const mirroredAsUtc = Date.UTC(
    mirrored.year,
    mirrored.month - 1,
    mirrored.day,
    mirrored.hour,
    mirrored.minute,
    mirrored.second,
  );
  return new Date(asUtc - (mirroredAsUtc - asUtc));
}

@Injectable()
export class CommunityStatsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: RedisCacheService,
  ) {}

  async getPublicStats(): Promise<CommunityPublicStats> {
    const cacheKey = 'public:community:stats';
    const cached = await this.cache.get<CommunityPublicStats>(cacheKey);
    if (cached) return cached;

    const startOfDay = startOfDayInTimeZone(PLATFORM_TIMEZONE);

    const [
      memberCount,
      activeListings,
      soldToday,
      newListingsToday,
      verifiedSellers,
    ] = await Promise.all([
      this.prisma.user.count({ where: { status: 'active' } }),
      this.prisma.listing.count({ where: { status: 'active' } }),
      this.prisma.listing.count({
        where: {
          status: 'sold',
          OR: [
            { endedAt: { gte: startOfDay } },
            { endedAt: null, updatedAt: { gte: startOfDay } },
          ],
        },
      }),
      this.prisma.listing.count({
        where: { activatedAt: { gte: startOfDay } },
      }),
      this.prisma.userVerification.count({
        where: { status: 'approved', badgeGranted: true },
      }),
    ]);

    const stats: CommunityPublicStats = {
      memberCount,
      activeListings,
      soldToday,
      newListingsToday,
      verifiedSellers,
    };

    await this.cache.set(cacheKey, stats, 120);
    return stats;
  }
}
