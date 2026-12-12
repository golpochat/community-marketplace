import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../../database/prisma.service';
import { NotificationDispatcherService } from './notification-dispatcher.service';

const MAX_RECIPIENTS = 75;
const CANDIDATE_BATCH = 200;

/** Last comma-separated segment of a location label (usually county / city). */
export function extractAreaToken(locationLabel: string): string | null {
  const parts = locationLabel
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length === 0) return null;
  const token = parts[parts.length - 1] ?? '';
  return token.length >= 3 ? token : null;
}

/**
 * Notifies buyers who already showed interest (favorites) in the same seller,
 * category, or area — never a global blast. Channels respect listingUpdates;
 * email also requires marketing opt-in (see NotificationPreferencesService).
 */
@Injectable()
export class ListingInterestNotificationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly dispatcher: NotificationDispatcherService,
  ) {}

  async notifyMatchedBuyers(listingId: string): Promise<void> {
    const listing = await this.prisma.listing.findUnique({
      where: { id: listingId },
      select: {
        id: true,
        title: true,
        sellerId: true,
        categoryId: true,
        locationLabel: true,
        status: true,
      },
    });
    if (!listing || listing.status !== 'active') return;

    const recipientIds = await this.resolveMatchedBuyerIds(listing);
    if (recipientIds.length === 0) return;

    const locationLabel = listing.locationLabel.trim() || 'your area';

    await Promise.all(
      recipientIds.map((userId) =>
        this.dispatcher.dispatch({
          userId,
          type: 'listing_created',
          templateKey: 'listing_created',
          variables: {
            listing_title: listing.title,
            location_label: locationLabel,
          },
          actionUrl: `/listings/${listingId}`,
          data: { listingId, match: 'interest' },
          channels: ['in_app', 'push', 'email'],
        }),
      ),
    );
  }

  private async resolveMatchedBuyerIds(listing: {
    id: string;
    sellerId: string;
    categoryId: string;
    locationLabel: string;
  }): Promise<string[]> {
    const ids = new Set<string>();
    const exclude = listing.sellerId;

    const addFromFavorites = async (where: {
      listing: Record<string, unknown>;
      userId?: Record<string, unknown>;
    }) => {
      if (ids.size >= MAX_RECIPIENTS) return;
      const rows = await this.prisma.listingFavorite.findMany({
        where: {
          listing: {
            id: { not: listing.id },
            ...where.listing,
          },
          userId: {
            not: exclude,
            ...(ids.size > 0 ? { notIn: [...ids] } : {}),
            ...where.userId,
          },
        },
        select: { userId: true },
        orderBy: { createdAt: 'desc' },
        take: CANDIDATE_BATCH,
      });
      for (const row of rows) {
        if (ids.size >= MAX_RECIPIENTS) break;
        if (row.userId === exclude) continue;
        ids.add(row.userId);
      }
    };

    // 1) Same-seller affinity (favorited another of this seller's listings)
    await addFromFavorites({ listing: { sellerId: listing.sellerId } });

    // 2) Same-category affinity
    await addFromFavorites({ listing: { categoryId: listing.categoryId } });

    // 3) Same-area affinity (shared county/city token in location label)
    const areaToken = extractAreaToken(listing.locationLabel);
    if (areaToken) {
      await addFromFavorites({
        listing: {
          locationLabel: { contains: areaToken, mode: 'insensitive' },
        },
      });
    }

    return [...ids];
  }
}
