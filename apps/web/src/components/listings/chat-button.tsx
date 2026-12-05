'use client';

import Link from 'next/link';

import { Button } from '@community-marketplace/ui';

import { useAuth } from '@/hooks/use-auth';
import { buildListingMessageHref } from '@/lib/marketplace-messaging';
import { WEB_APP_ROUTES } from '@/lib/rbac-routes';

interface ChatButtonProps {
  listingId: string;
  sellerId: string;
}

function authHrefForMessage(listingId: string, sellerId: string, mode: 'login' | 'register') {
  const returnUrl = buildListingMessageHref(listingId, sellerId);
  const base = mode === 'login' ? WEB_APP_ROUTES.login : WEB_APP_ROUTES.register;
  return `${base}?returnUrl=${encodeURIComponent(returnUrl)}`;
}

export function ChatButton({ listingId, sellerId }: ChatButtonProps) {
  const { isAuthenticated, user } = useAuth();
  const messageHref = buildListingMessageHref(listingId, sellerId);

  if (!isAuthenticated) {
    return (
      <Link
        href={authHrefForMessage(listingId, sellerId, 'login')}
        className="block w-full"
      >
        <Button type="button" variant="outline" className="w-full">
          Sign in to message
        </Button>
      </Link>
    );
  }

  if (user?.id === sellerId) {
    return null;
  }

  return (
    <Link href={messageHref} className="block w-full">
      <Button type="button" variant="outline" className="w-full">
        Message seller
      </Button>
    </Link>
  );
}

export function ChatLoginHint({
  listingId,
  sellerId,
}: {
  listingId?: string;
  sellerId?: string;
}) {
  const { isAuthenticated } = useAuth();
  if (isAuthenticated) return null;

  const loginHref =
    listingId && sellerId
      ? authHrefForMessage(listingId, sellerId, 'login')
      : WEB_APP_ROUTES.login;
  const registerHref =
    listingId && sellerId
      ? authHrefForMessage(listingId, sellerId, 'register')
      : WEB_APP_ROUTES.register;

  return (
    <p className="text-xs text-muted-foreground">
      <Link href={loginHref} className="font-medium text-primary hover:underline">
        Sign in
      </Link>
      {' or '}
      <Link href={registerHref} className="font-medium text-primary hover:underline">
        join
      </Link>
      {' to message sellers. No guest enquiry form — chat keeps history and the listing link.'}
    </p>
  );
}
