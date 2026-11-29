import type { PrismaClient } from '../../generated/prisma';

const STAFF_ROLE_CODES = ['SUPER_ADMIN', 'ADMIN'] as const;

export interface CleanMarketplaceCommerceOptions {
  dryRun?: boolean;
  /** Extra emails to keep (case-insensitive), beyond staff roles. */
  keepEmails?: string[];
}

export interface CleanMarketplaceCommerceResult {
  dryRun: boolean;
  keptUserCount: number;
  keptEmails: string[];
  deletedUserCount: number;
  counts: Record<string, number>;
}

function parseKeepEmails(raw?: string[]): string[] {
  const fromEnv = (process.env.KEEP_EMAILS ?? '')
    .split(',')
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
  const fromOpts = (raw ?? []).map((value) => value.trim().toLowerCase()).filter(Boolean);
  return [...new Set([...fromEnv, ...fromOpts])];
}

/**
 * Wipe marketplace commerce noise for a fresh closed pilot while keeping staff,
 * roles, categories, platform settings, monetization catalog, and notification templates.
 *
 * Does not touch Stripe Dashboard objects — only the app database.
 */
export async function cleanMarketplaceCommerce(
  prisma: PrismaClient,
  options: CleanMarketplaceCommerceOptions = {},
): Promise<CleanMarketplaceCommerceResult> {
  const dryRun = options.dryRun ?? process.env.DRY_RUN === '1';
  const keepEmails = parseKeepEmails(options.keepEmails);

  const staffUsers = await prisma.user.findMany({
    where: {
      OR: [
        { primaryRole: { code: { in: [...STAFF_ROLE_CODES] } } },
        ...(keepEmails.length ? [{ email: { in: keepEmails, mode: 'insensitive' as const } }] : []),
      ],
    },
    select: { id: true, email: true, primaryRole: { select: { code: true } } },
  });

  const keepIds = staffUsers.map((user) => user.id);
  if (keepIds.length === 0) {
    throw new Error(
      'Refusing to run: no staff/keep users found. Seed SUPER_ADMIN/ADMIN first or set KEEP_EMAILS.',
    );
  }

  const deleteUserWhere = { id: { notIn: keepIds } };
  const deleteUsers = await prisma.user.findMany({
    where: deleteUserWhere,
    select: { id: true, email: true },
  });
  const deleteIds = deleteUsers.map((user) => user.id);

  const counts: Record<string, number> = {
    users_to_delete: deleteIds.length,
    listings: await prisma.listing.count(),
    stores: await prisma.store.count(),
    payments: await prisma.payment.count(),
    payment_refunds: await prisma.paymentRefund.count(),
    payouts: await prisma.payout.count(),
    marketplace_disputes: await prisma.marketplaceDispute.count(),
    chat_threads: await prisma.chatThread.count(),
    platform_purchases: await prisma.platformPurchase.count(),
    notifications_non_staff: await prisma.notification.count({
      where: { userId: { notIn: keepIds } },
    }),
  };

  if (dryRun) {
    return {
      dryRun: true,
      keptUserCount: keepIds.length,
      keptEmails: staffUsers.map((user) => user.email),
      deletedUserCount: deleteIds.length,
      counts,
    };
  }

  // Explicit order: leaf commerce rows → listings/stores → non-staff users.
  await prisma.$transaction(
    async (tx) => {
      await tx.disputeMessage.deleteMany({});
      await tx.disputeEvidence.deleteMany({});
      await tx.marketplaceDispute.deleteMany({});
      await tx.paymentRefund.deleteMany({});
      await tx.paymentDispute.deleteMany({});
      await tx.cashbackGrant.deleteMany({});
      await tx.walletTransaction.deleteMany({});
      await tx.ledgerEntry.deleteMany({});
      await tx.payout.deleteMany({});
      await tx.paymentAuditLog.deleteMany({});
      await tx.payment.deleteMany({});

      await tx.chatMessageFlag.deleteMany({});
      await tx.chatMessage.deleteMany({});
      await tx.chatThread.deleteMany({});
      await tx.chatBan.deleteMany({});

      await tx.sellerReview.deleteMany({});
      await tx.buyerReview.deleteMany({});
      await tx.listingFavorite.deleteMany({});
      await tx.listingReport.deleteMany({});
      await tx.listingAuditLog.deleteMany({});
      await tx.listingReviewMessage.deleteMany({});
      await tx.listingStatusChangeLog.deleteMany({});
      await tx.listingImage.deleteMany({});
      await tx.listingDeliveryOption.deleteMany({});
      await tx.deliveryChangeLog.deleteMany({});
      await tx.priceChangeLog.deleteMany({});
      await tx.titleChangeLog.deleteMany({});
      await tx.listingShare.deleteMany({});
      await tx.shortLink.deleteMany({});
      await tx.listingReserve.deleteMany({});
      await tx.fraudSignal.deleteMany({});
      await tx.aiGenerationLog.deleteMany({});

      await tx.couponRedemption.deleteMany({});
      await tx.platformPurchase.deleteMany({});
      if (deleteIds.length > 0) {
        await tx.coupon.deleteMany({ where: { createdById: { in: deleteIds } } });
      }

      await tx.listing.deleteMany({});
      await tx.store.deleteMany({});

      await tx.stripeConnectAccount.deleteMany({});
      await tx.buyerWallet.deleteMany({});
      await tx.buyerCashbackRule.deleteMany({});

      await tx.moderationAppeal.deleteMany({});
      await tx.moderationAction.deleteMany({});
      await tx.moderationReport.deleteMany({});
      await tx.moderationAuditLog.deleteMany({});

      await tx.sellerVerificationRequest.deleteMany({
        where: { userId: { notIn: keepIds } },
      });
      await tx.sellerStatusHistory.deleteMany({
        where: { userId: { notIn: keepIds } },
      });
      await tx.userVerification.deleteMany({
        where: { userId: { notIn: keepIds } },
      });
      await tx.userBan.deleteMany({
        where: { userId: { notIn: keepIds } },
      });
      await tx.deviceToken.deleteMany({
        where: { userId: { notIn: keepIds } },
      });
      await tx.authSession.deleteMany({
        where: { userId: { notIn: keepIds } },
      });
      await tx.notificationLog.deleteMany({});
      await tx.notification.deleteMany({
        where: { userId: { notIn: keepIds } },
      });
      await tx.userPermission.deleteMany({
        where: { userId: { notIn: keepIds } },
      });
      await tx.userSettings.deleteMany({
        where: { userId: { notIn: keepIds } },
      });
      await tx.userProfile.deleteMany({
        where: { userId: { notIn: keepIds } },
      });
      if (deleteIds.length > 0) {
        await tx.adminInvitation.deleteMany({ where: { invitedById: { in: deleteIds } } });
      }

      await tx.searchAnalyticsEvent.deleteMany({});
      await tx.processedStripeEvent.deleteMany({});
      await tx.pendingRegistration.deleteMany({});
      await tx.authOtp.deleteMany({});
      await tx.authLoginAudit.deleteMany({});

      // Null optional FKs that still point at commerce users, then delete them.
      await tx.userAuditLog.updateMany({
        where: { targetUserId: { in: deleteIds } },
        data: { targetUserId: null },
      });
      await tx.userAuditLog.updateMany({
        where: { actorId: { in: deleteIds } },
        data: { actorId: null },
      });
      await tx.userPermission.updateMany({
        where: { grantedById: { in: deleteIds } },
        data: { grantedById: null },
      });

      if (deleteIds.length > 0) {
        await tx.user.deleteMany({ where: { id: { in: deleteIds } } });
      }
    },
    { timeout: 120_000 },
  );

  return {
    dryRun: false,
    keptUserCount: keepIds.length,
    keptEmails: staffUsers.map((user) => user.email),
    deletedUserCount: deleteIds.length,
    counts,
  };
}
