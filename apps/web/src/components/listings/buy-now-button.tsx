'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import type { Listing, ListingDeliverySelection } from '@community-marketplace/types';
import { canActAsBuyer } from '@community-marketplace/types';
import { Button, cn } from '@community-marketplace/ui';
import { COMMERCE_PUBLIC_COPY, formatCurrency } from '@community-marketplace/utils';

import { useAuth } from '@/hooks/use-auth';
import { WEB_APP_ROUTES } from '@/lib/rbac-routes';
import { paymentsService } from '@/services/payments.service';

interface BuyNowButtonProps {
  listing: Pick<Listing, 'id' | 'status' | 'sellerId' | 'reservation'> & {
    price?: number;
    currency?: string;
    deliveryOptions?: ListingDeliverySelection[];
    seller?: Pick<NonNullable<Listing['seller']>, 'cardCheckoutReady'>;
    /** Chat preview may pass readiness at the top level. */
    cardCheckoutReady?: boolean;
  };
  className?: string;
}

const PURCHASE_BLOCKED_MESSAGE =
  'Sign in to purchase this item, or complete registration if your account is not active yet.';

function formatCheckoutError(message: string): string {
  if (
    message.includes('Insufficient role') ||
    message.includes('Only buyers can initiate payments') ||
    message.includes('Only marketplace members')
  ) {
    return PURCHASE_BLOCKED_MESSAGE;
  }
  if (message.includes('Stripe Connect') || message.includes('not ready to receive')) {
    return COMMERCE_PUBLIC_COPY.cardCheckoutUnavailableHint;
  }
  if (message.includes('not available for purchase')) {
    return 'This listing is no longer available for purchase.';
  }
  if (
    message.includes('Select collection or a delivery option') ||
    message.includes('delivery option is not available')
  ) {
    return message;
  }
  return message;
}

function resolveCardCheckoutReady(
  listing: BuyNowButtonProps['listing'],
): boolean | undefined {
  if (typeof listing.cardCheckoutReady === 'boolean') {
    return listing.cardCheckoutReady;
  }
  if (typeof listing.seller?.cardCheckoutReady === 'boolean') {
    return listing.seller.cardCheckoutReady;
  }
  return undefined;
}

function optionPrice(option: ListingDeliverySelection): number {
  if (typeof option.price === 'number' && Number.isFinite(option.price)) {
    return Math.max(0, option.price);
  }
  if (typeof option.customPrice === 'number' && Number.isFinite(option.customPrice)) {
    return Math.max(0, option.customPrice);
  }
  return 0;
}

function optionLabel(option: ListingDeliverySelection): string {
  return option.customLabel?.trim() || option.label || 'Delivery';
}

function PurchaseBlockedHint({ className }: { className?: string }) {
  return (
    <p className={cn('text-center text-xs', className)}>
      <span className="text-muted-foreground">{PURCHASE_BLOCKED_MESSAGE} </span>
      <Link href={WEB_APP_ROUTES.login} className="font-medium text-primary hover:underline">
        Sign in
      </Link>
      <span className="text-muted-foreground"> or </span>
      <Link href={WEB_APP_ROUTES.register} className="font-medium text-primary hover:underline">
        create an account
      </Link>
      <span className="text-muted-foreground">.</span>
    </p>
  );
}

export function BuyNowButton({ listing, className }: BuyNowButtonProps) {
  const { isAuthenticated, user } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const deliveryOptions = listing.deliveryOptions ?? [];
  const currency = listing.currency ?? 'EUR';
  const itemPrice = typeof listing.price === 'number' ? listing.price : undefined;

  const [deliveryOptionId, setDeliveryOptionId] = useState(() =>
    deliveryOptions.length === 1 ? deliveryOptions[0]?.deliveryOptionId ?? '' : '',
  );

  useEffect(() => {
    if (deliveryOptions.length === 1) {
      setDeliveryOptionId(deliveryOptions[0]?.deliveryOptionId ?? '');
      return;
    }
    setDeliveryOptionId((current) =>
      current && deliveryOptions.some((option) => option.deliveryOptionId === current)
        ? current
        : '',
    );
  }, [deliveryOptions]);

  const selected = deliveryOptions.find((o) => o.deliveryOptionId === deliveryOptionId);
  const deliveryPrice = selected ? optionPrice(selected) : 0;
  const estimatedTotal =
    itemPrice != null ? itemPrice + (selected || deliveryOptions.length === 0 ? deliveryPrice : 0) : null;

  const isReservingBuyer = Boolean(listing.reservation?.iAmReservingBuyer);
  const canBuy =
    listing.status === 'active' || (listing.status === 'reserved' && isReservingBuyer);
  const cardCheckoutReady = resolveCardCheckoutReady(listing);
  const cardPayBlocked = cardCheckoutReady === false;
  const needsDeliveryChoice = deliveryOptions.length > 1 && !deliveryOptionId;

  if (!canBuy) return null;
  if (isAuthenticated && user?.id === listing.sellerId) return null;

  if (isAuthenticated && user?.role && !canActAsBuyer(user.role)) {
    return <PurchaseBlockedHint className={className} />;
  }

  if (cardPayBlocked) {
    return (
      <div className={className}>
        <Button
          type="button"
          className="w-full font-semibold"
          size="default"
          disabled
          aria-disabled="true"
        >
          {COMMERCE_PUBLIC_COPY.cardCheckoutUnavailable}
        </Button>
        <p className="mt-2 text-center text-xs text-muted-foreground">
          {COMMERCE_PUBLIC_COPY.cardCheckoutUnavailableHint}
        </p>
      </div>
    );
  }

  async function handleBuy() {
    if (!isAuthenticated) {
      router.push(`${WEB_APP_ROUTES.login}?returnUrl=${encodeURIComponent(window.location.pathname)}`);
      return;
    }

    if (deliveryOptions.length > 1 && !deliveryOptionId) {
      setError('Select collection or a delivery option before paying.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const session = await paymentsService.createCheckoutSession(
        listing.id,
        deliveryOptionId || undefined,
      );
      if (session.checkoutUrl) {
        window.location.href = session.checkoutUrl;
        return;
      }
      router.push(WEB_APP_ROUTES.accountPurchases);
    } catch (err) {
      setError(formatCheckoutError(err instanceof Error ? err.message : 'Checkout failed'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={className}>
      {deliveryOptions.length > 0 && (
        <fieldset className="mb-3 space-y-2">
          <legend className="text-sm font-medium text-foreground">
            {deliveryOptions.length === 1 ? 'Fulfilment' : 'Choose collection or delivery'}
          </legend>
          <div className="space-y-2">
            {deliveryOptions.map((option) => {
              const price = optionPrice(option);
              const label = optionLabel(option);
              const id = `delivery-${listing.id}-${option.deliveryOptionId}`;
              return (
                <label
                  key={option.deliveryOptionId}
                  htmlFor={id}
                  className={cn(
                    'flex cursor-pointer items-start gap-2 rounded-md border border-border px-3 py-2 text-sm',
                    deliveryOptionId === option.deliveryOptionId && 'border-primary bg-muted/40',
                  )}
                >
                  <input
                    id={id}
                    type="radio"
                    name={`delivery-${listing.id}`}
                    className="mt-1"
                    checked={deliveryOptionId === option.deliveryOptionId}
                    onChange={() => {
                      setDeliveryOptionId(option.deliveryOptionId);
                      setError(null);
                    }}
                  />
                  <span className="flex-1">
                    <span className="font-medium text-foreground">{label}</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {price > 0 ? formatCurrency(price, currency) : 'No extra charge'}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
          {estimatedTotal != null && selected && (
            <p className="text-xs text-muted-foreground">
              Card total: {formatCurrency(estimatedTotal, currency)}
              {deliveryPrice > 0 ? ` (item + delivery)` : ''}
            </p>
          )}
        </fieldset>
      )}
      <Button
        type="button"
        className="w-full font-semibold shadow-brand-sm"
        size="default"
        disabled={loading || needsDeliveryChoice}
        onClick={() => void handleBuy()}
      >
        {loading ? 'Redirecting to checkout…' : 'Buy now'}
      </Button>
      {error && <p className="mt-2 text-center text-xs text-destructive">{error}</p>}
      {!isAuthenticated && (
        <p className="mt-2 text-center text-xs text-muted-foreground">
          <Link href={WEB_APP_ROUTES.login} className="font-medium text-primary hover:underline">
            Log in
          </Link>
          {' to purchase securely with Stripe.'}
        </p>
      )}
    </div>
  );
}
