import { BadRequestException, Injectable } from '@nestjs/common';

import type { PendingReviewItem } from '@community-marketplace/types';
import type { CreateBuyerReviewInput } from '@community-marketplace/validation';

import { PrismaService } from '../../database/prisma.service';

const OPEN_DISPUTE_STATUSES = ['open', 'awaiting_evidence', 'under_review'] as const;
const ACTIVE_REFUND_STATUSES = ['pending', 'approved', 'processed'] as const;

/** Succeeded sale with no active refund request and no open marketplace dispute. */
function settledSaleWhere() {
  return {
    NOT: {
      OR: [
        { refunds: { some: { status: { in: [...ACTIVE_REFUND_STATUSES] } } } },
        {
          marketplaceDisputes: {
            some: { disputeStatus: { in: [...OPEN_DISPUTE_STATUSES] } },
          },
        },
      ],
    },
  };
}

export interface BuyerReviewRecord {
  id: string;
  buyerId: string;
  sellerId: string;
  listingId?: string;
  rating: number;
  comment?: string;
  createdAt: string;
}

@Injectable()
export class SellerBuyerReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(sellerId: string, dto: CreateBuyerReviewInput): Promise<BuyerReviewRecord> {
    const listing = await this.prisma.listing.findUnique({
      where: { id: dto.listingId },
      select: { id: true, sellerId: true },
    });
    if (!listing || listing.sellerId !== sellerId) {
      throw new BadRequestException('Listing not found for this seller');
    }

    const payment = await this.prisma.payment.findFirst({
      where: {
        listingId: dto.listingId,
        sellerId,
        buyerId: dto.buyerId,
        status: 'succeeded',
        ...settledSaleWhere(),
      },
    });
    if (!payment) {
      throw new BadRequestException(
        'You can only review buyers after a completed sale with no open refund or dispute',
      );
    }

    const row = await this.prisma.buyerReview.upsert({
      where: {
        sellerId_listingId: { sellerId, listingId: dto.listingId },
      },
      create: {
        buyerId: dto.buyerId,
        sellerId,
        listingId: dto.listingId,
        paymentId: payment.id,
        rating: dto.rating,
        comment: dto.comment?.trim() || null,
      },
      update: {
        rating: dto.rating,
        comment: dto.comment?.trim() || null,
      },
    });

    return {
      id: row.id,
      buyerId: row.buyerId,
      sellerId: row.sellerId,
      listingId: row.listingId ?? undefined,
      rating: row.rating,
      comment: row.comment ?? undefined,
      createdAt: row.createdAt.toISOString(),
    };
  }

  async findPendingForSeller(sellerId: string): Promise<PendingReviewItem[]> {
    const payments = await this.prisma.payment.findMany({
      where: {
        sellerId,
        status: 'succeeded',
        ...settledSaleWhere(),
      },
      include: {
        listing: { select: { id: true, title: true } },
        buyer: { select: { id: true, displayName: true, email: true } },
      },
      orderBy: { updatedAt: 'desc' },
      take: 50,
    });

    if (payments.length === 0) return [];

    const reviewedListingIds = new Set(
      (
        await this.prisma.buyerReview.findMany({
          where: { sellerId, listingId: { in: payments.map((p) => p.listingId) } },
          select: { listingId: true },
        })
      )
        .map((row) => row.listingId)
        .filter(Boolean),
    );

    return payments
      .filter((payment) => !reviewedListingIds.has(payment.listingId))
      .map((payment) => ({
        listingId: payment.listingId,
        listingTitle: payment.listing.title,
        paymentId: payment.id,
        counterpartyId: payment.buyerId,
        counterpartyName: payment.buyer.displayName ?? payment.buyer.email,
        completedAt: payment.updatedAt.toISOString(),
      }));
  }
}
