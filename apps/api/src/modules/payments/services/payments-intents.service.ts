import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import type {
  Payment,
  PaymentIntentResponse,
} from '@community-marketplace/types';
import type {
  ConfirmPaymentInput,
  CreatePaymentIntentInput,
} from '@community-marketplace/validation';

import { EventBusService } from '../../../events/event-bus.service';
import { PrismaService } from '../../../database/prisma.service';
import { mapPayment } from '../mappers/payment.mapper';
import { PlatformFeeService } from '../../monetization/services/platform-fee.service';
import { resolveCheckoutDelivery } from '../lib/checkout-delivery.lib';
import { buildPaymentIntentParams } from '../lib/stripe-charge.lib';
import { PaymentsAuditService } from './payments-audit.service';
import { PaymentCompletionService } from './payment-completion.service';
import { PaymentsFraudService } from './payments-fraud.service';
import { StripeConnectService } from './stripe-connect.service';

@Injectable()
export class PaymentsIntentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly stripeConnect: StripeConnectService,
    private readonly fraud: PaymentsFraudService,
    private readonly audit: PaymentsAuditService,
    private readonly completion: PaymentCompletionService,
    private readonly eventBus: EventBusService,
    private readonly platformFee: PlatformFeeService,
  ) {}

  async createPaymentIntent(
    buyerId: string,
    dto: CreatePaymentIntentInput,
  ): Promise<PaymentIntentResponse> {
    const listing = await this.prisma.listing.findUnique({
      where: { id: dto.listingId },
      select: { id: true, sellerId: true, price: true, currency: true, status: true },
    });
    if (!listing) throw new NotFoundException('Listing not found');

    await this.fraud.validatePurchase(buyerId, dto.listingId, listing.sellerId);
    const connectAccount = await this.stripeConnect.assertSellerCanReceivePayments(
      listing.sellerId,
    );

    const pricing = await resolveCheckoutDelivery({
      prisma: this.prisma,
      listingId: listing.id,
      itemAmount: Number(listing.price),
      deliveryOptionId: dto.deliveryOptionId,
    });

    const currency = listing.currency.toUpperCase();
    const { feePercent, platformFee } = await this.platformFee.calculatePlatformFee(
      pricing.itemAmount,
      listing.sellerId,
    );
    const amountCents = Math.round(pricing.totalAmount * 100);
    if (amountCents <= 0) {
      throw new BadRequestException('Payment total must be greater than zero');
    }

    const stripe = this.stripeConnect.getStripeClient();

    let providerPaymentId: string;
    let clientSecret: string;

    const row = await this.prisma.payment.create({
      data: {
        listingId: listing.id,
        buyerId,
        sellerId: listing.sellerId,
        amount: pricing.totalAmount,
        itemAmount: pricing.itemAmount,
        deliveryAmount: pricing.deliveryAmount,
        deliveryOptionId: pricing.deliveryOptionId,
        deliveryLabel: pricing.deliveryLabel,
        platformFee,
        feePercentApplied: feePercent,
        currency,
        method: dto.method,
        status: 'pending',
      },
    });

    if (stripe) {
      const intent = await stripe.paymentIntents.create(
        buildPaymentIntentParams({
          amountCents,
          currency,
          platformFeeCents: Math.round(platformFee * 100),
          connectAccountId: connectAccount.stripeAccountId,
          metadata: {
            listingId: listing.id,
            buyerId,
            sellerId: listing.sellerId,
            paymentId: row.id,
          },
        }),
      );
      providerPaymentId = intent.id;
      clientSecret = intent.client_secret ?? '';
    } else {
      providerPaymentId = `pi_dev_${Date.now()}`;
      clientSecret = `pi_dev_secret_${Date.now()}`;
    }

    const updated = await this.prisma.payment.update({
      where: { id: row.id },
      data: {
        providerPaymentId,
        clientSecret,
      },
    });

    await this.audit.record('payment_created', buyerId, row.id, {
      listingId: listing.id,
      amount: pricing.totalAmount,
      itemAmount: pricing.itemAmount,
      deliveryAmount: pricing.deliveryAmount,
      deliveryOptionId: pricing.deliveryOptionId,
    });

    this.eventBus.publish({
      type: 'payment.created',
      payload: { paymentId: row.id, listingId: listing.id, buyerId },
      timestamp: new Date(),
    });

    return { payment: mapPayment(updated), clientSecret };
  }

  async confirmPayment(
    buyerId: string,
    dto: ConfirmPaymentInput,
  ): Promise<Payment> {
    const row = await this.prisma.payment.findUnique({
      where: { id: dto.paymentId },
    });
    if (!row) throw new NotFoundException('Payment not found');
    if (row.buyerId !== buyerId) {
      throw new BadRequestException('You can only confirm your own payments');
    }
    if (row.status !== 'pending' && row.status !== 'processing') {
      throw new BadRequestException(`Payment cannot be confirmed in status ${row.status}`);
    }

    const stripe = this.stripeConnect.getStripeClient();
    if (stripe && row.providerPaymentId) {
      const intent = await stripe.paymentIntents.retrieve(row.providerPaymentId);
      const status =
        intent.status === 'succeeded'
          ? 'succeeded'
          : intent.status === 'processing'
            ? 'processing'
            : intent.status === 'canceled'
              ? 'failed'
              : 'pending';

      if (status === 'succeeded') {
        await this.audit.record('payment_confirmed', buyerId, row.id, {
          stripeStatus: intent.status,
        });
        await this.completion.finalizeSuccessfulPayment(row.id, intent.id);
        const finalized = await this.prisma.payment.findUnique({ where: { id: row.id } });
        return mapPayment(finalized!);
      }

      const updated = await this.prisma.payment.update({
        where: { id: row.id },
        data: { status },
      });

      await this.audit.record('payment_confirmed', buyerId, row.id, {
        stripeStatus: intent.status,
      });

      return mapPayment(updated);
    }

    await this.audit.record('payment_confirmed', buyerId, row.id);
    await this.completion.finalizeSuccessfulPayment(row.id);
    const finalized = await this.prisma.payment.findUnique({ where: { id: row.id } });
    return mapPayment(finalized!);
  }
}
