'use client';

import Link from 'next/link';

import { Button } from '@community-marketplace/ui';

import { useAuth } from '@/hooks/use-auth';
import { buildListingMessageHref } from '@/lib/marketplace-messaging';
import { WEB_APP_ROUTES } from '@/lib/rbac-routes';

interface StoreContactButtonProps {
  sellerId: string;
  listingId?: string;
  label?: string;
  icon?: React.ReactNode;
  className?: string;
  /** Phone bar is omitted entirely when this viewer cannot message the store. */
  frame?: 'inline' | 'mobile-bar';
}

export function StoreContactButton({
  sellerId,
  listingId,
  label = 'Message seller',
  icon,
  className,
  frame = 'inline',
}: StoreContactButtonProps) {
  const { isAuthenticated, user } = useAuth();

  let content: React.ReactNode = null;

  if (!listingId) {
    content = (
      <Button className={className} disabled title="No active listings to message about">
        {icon}
        {label}
      </Button>
    );
  } else if (!isAuthenticated) {
    const returnUrl = buildListingMessageHref(listingId, sellerId);
    content = (
      <Link
        href={`${WEB_APP_ROUTES.login}?returnUrl=${encodeURIComponent(returnUrl)}`}
        className={className}
      >
        <Button className="w-full">Sign in to message</Button>
      </Link>
    );
  } else if (user?.id !== sellerId) {
    content = (
      <Link
        href={buildListingMessageHref(listingId, sellerId)}
        className={className ?? 'block w-full'}
      >
        <Button className="w-full">
          {icon}
          {label}
        </Button>
      </Link>
    );
  }

  if (!content) return null;

  if (frame === 'mobile-bar') {
    return (
      <div className="fixed inset-x-0 z-40 border-t border-border bg-card/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-lg backdrop-blur-sm lg:hidden [bottom:var(--cookie-banner-offset,0px)]">
        {content}
      </div>
    );
  }

  return content;
}
