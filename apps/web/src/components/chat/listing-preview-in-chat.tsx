import Link from 'next/link';

import type { ChatListingPreview } from '@community-marketplace/types';
import { formatCurrency } from '@community-marketplace/utils';

import { ListingMediaImage } from '@/components/listings/listing-media-image';
import { buildListingPath } from '@/lib/listing-slug';

interface ListingPreviewInChatProps {
  preview: ChatListingPreview;
}

export function ListingPreviewInChat({ preview }: ListingPreviewInChatProps) {
  return (
    <Link
      href={buildListingPath(preview)}
      className="flex gap-3 rounded-lg border border-border bg-muted/50 p-2 transition-colors hover:bg-muted"
    >
      <div className="h-12 w-12 shrink-0 overflow-hidden rounded">
        <ListingMediaImage
          imageUrl={preview.imageUrl}
          variant="thumb"
          alt={preview.title}
          rounded="sm"
          className="h-12 w-12"
        />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
          About this listing
        </p>
        <p className="truncate text-xs font-medium text-foreground">{preview.title}</p>
        <p className="text-xs text-muted-foreground">
          {formatCurrency(preview.price, preview.currency)}
          <span className="ml-2 font-medium text-[hsl(var(--dashboard-accent))]">View listing →</span>
        </p>
      </div>
    </Link>
  );
}
