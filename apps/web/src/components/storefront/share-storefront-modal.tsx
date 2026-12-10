'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, X } from 'lucide-react';

import { generateStoreShareText } from '@community-marketplace/utils';
import { Button, cn } from '@community-marketplace/ui';

import { ListingQrCode } from '@/components/listings/ListingQrCode';
import { ShareLinkPreview } from '@/components/listings/share-link-preview';
import { useDismissibleOverlay } from '@/hooks/use-dismissible-overlay';
import {
  extractShareSubtitle,
  SHARE_MORE_PLATFORMS,
  SHARE_PRIMARY_PLATFORMS,
  type SharePlatformAction,
} from '@/lib/share-platform-config';
import { getPublicStorefrontPath } from '@/lib/storefront-path';
import { buildShareLinks } from '@/services/share.service';

export interface StorefrontSharePreview {
  title: string;
  description: string;
  imageUrl?: string;
}

interface ShareStorefrontModalProps {
  slug: string;
  name: string;
  description?: string;
  location?: string;
  linkPreview?: StorefrontSharePreview;
  open: boolean;
  onClose: () => void;
}

function CollapsibleSection({
  label,
  open,
  onToggle,
  children,
}: {
  label: string;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="border-t border-border pt-3">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between text-sm font-medium text-foreground"
        aria-expanded={open}
      >
        {label}
        <ChevronDown className={cn('h-4 w-4 text-muted-foreground transition-transform', open && 'rotate-180')} />
      </button>
      {open && <div className="mt-3">{children}</div>}
    </div>
  );
}

function PlatformButton({
  action,
  onActivate,
}: {
  action: SharePlatformAction;
  onActivate: () => void;
}) {
  const Icon = action.icon;

  return (
    <button
      type="button"
      onClick={onActivate}
      className="flex flex-col items-center gap-1.5 rounded-lg border border-border bg-card p-3 text-center transition-colors duration-150 hover:border-primary/30 hover:bg-primary/5"
    >
      <Icon className="h-5 w-5 text-primary" aria-hidden />
      <span className="text-xs font-medium text-foreground">{action.label}</span>
    </button>
  );
}

function resolveStoreUrl(slug: string): string {
  const path = getPublicStorefrontPath(slug);
  if (typeof window === 'undefined') return path;
  return `${window.location.origin}${path}`;
}

export function ShareStorefrontModal({
  slug,
  name,
  description,
  location,
  linkPreview,
  open,
  onClose,
}: ShareStorefrontModalProps) {
  const [copied, setCopied] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [showQr, setShowQr] = useState(false);

  const supportsNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  useDismissibleOverlay({ open, onClose });

  const storeUrl = useMemo(() => (open ? resolveStoreUrl(slug) : ''), [open, slug]);
  const shareText = useMemo(
    () =>
      storeUrl
        ? generateStoreShareText(
            { name, description, location },
            storeUrl,
          )
        : '',
    [storeUrl, name, description, location],
  );

  useEffect(() => {
    if (!open) {
      setShowMore(false);
      setShowPreview(false);
      setShowQr(false);
      setCopied(false);
    }
  }, [open]);

  const copyLink = useCallback(async () => {
    if (!storeUrl) return;
    try {
      await navigator.clipboard.writeText(storeUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }, [storeUrl]);

  const nativeShare = useCallback(async () => {
    if (!supportsNativeShare || !storeUrl) return;
    try {
      await navigator.share({ title: name, text: shareText, url: storeUrl });
      onClose();
    } catch {
      // User cancelled share sheet.
    }
  }, [supportsNativeShare, storeUrl, shareText, name, onClose]);

  const handlePlatform = useCallback(
    async (action: SharePlatformAction, links: ReturnType<typeof buildShareLinks>) => {
      if (action.kind === 'copy') {
        await copyLink();
        return;
      }

      if (action.external) {
        window.open(action.href(links), '_blank', 'noopener,noreferrer');
      } else {
        window.location.href = action.href(links);
      }
      onClose();
    },
    [copyLink, onClose],
  );

  if (!open || typeof document === 'undefined') return null;

  const links = storeUrl ? buildShareLinks(storeUrl, shareText, name) : null;
  const subtitle = shareText ? extractShareSubtitle(shareText) : undefined;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center sm:p-4">
      <button
        type="button"
        className="absolute inset-0 bg-black/50"
        aria-label="Close share dialog"
        onClick={onClose}
      />
      <div
        className="relative z-[101] flex max-h-[90vh] w-full flex-col rounded-t-2xl bg-card shadow-xl sm:max-w-sm sm:rounded-xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-storefront-title"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-4 py-4 sm:px-5">
          <div className="min-w-0">
            <h2 id="share-storefront-title" className="text-base font-semibold text-foreground">
              Share storefront
            </h2>
            <p className="mt-0.5 line-clamp-1 text-sm text-muted-foreground">{name}</p>
            {subtitle && subtitle !== name && (
              <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="overflow-y-auto px-4 py-4 sm:px-5">
          {storeUrl && links && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/50 p-2">
                <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">{storeUrl}</span>
                <Button type="button" size="sm" variant="outline" onClick={() => void copyLink()}>
                  {copied ? 'Copied' : 'Copy'}
                </Button>
              </div>

              {linkPreview?.imageUrl ? (
                <ShareLinkPreview
                  title={linkPreview.title}
                  description={linkPreview.description}
                  imageUrl={linkPreview.imageUrl}
                  url={storeUrl}
                />
              ) : null}

              {supportsNativeShare && (
                <Button type="button" className="w-full" onClick={() => void nativeShare()}>
                  Share via device
                </Button>
              )}

              <div className="grid grid-cols-3 gap-2">
                {SHARE_PRIMARY_PLATFORMS.map((action) => (
                  <PlatformButton
                    key={action.id}
                    action={action}
                    onActivate={() => void handlePlatform(action, links)}
                  />
                ))}
              </div>

              <CollapsibleSection
                label="More apps"
                open={showMore}
                onToggle={() => setShowMore((value) => !value)}
              >
                <div className="grid grid-cols-4 gap-2">
                  {SHARE_MORE_PLATFORMS.map((action) => (
                    <PlatformButton
                      key={action.id}
                      action={action}
                      onActivate={() => void handlePlatform(action, links)}
                    />
                  ))}
                </div>
              </CollapsibleSection>

              <CollapsibleSection
                label="Preview message"
                open={showPreview}
                onToggle={() => setShowPreview((value) => !value)}
              >
                <div className="rounded-lg border border-border bg-muted/50 p-3 text-sm text-foreground whitespace-pre-wrap">
                  {shareText}
                </div>
              </CollapsibleSection>

              <CollapsibleSection
                label="QR code"
                open={showQr}
                onToggle={() => setShowQr((value) => !value)}
              >
                <ListingQrCode shortUrl={storeUrl} title={name} compact />
              </CollapsibleSection>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
