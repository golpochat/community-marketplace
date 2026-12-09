'use client';

import Link from 'next/link';

import type { ChatInboxItem } from '@community-marketplace/types';

import { ChatVerificationBadge } from '@/components/chat/chat-verification-badge';
import { buildListingPath } from '@/lib/listing-slug';

interface ConversationListProps {
  items: ChatInboxItem[];
  activeThreadId?: string;
  onSelect: (threadId: string) => void;
}

function previewText(item: ChatInboxItem): string | undefined {
  return item.lastMessage?.content ?? item.thread.lastMessagePreview;
}

export function ConversationList({
  items,
  activeThreadId,
  onSelect,
}: ConversationListProps) {
  if (!items.length) {
    return (
      <div className="flex h-full min-h-[16rem] flex-col justify-center gap-3 p-5">
        <div>
          <p className="text-sm font-medium text-foreground">No conversations yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Open a listing and use Message seller — your chat history stays here with a link to
            that listing.
          </p>
        </div>
        <Link
          href="/listings"
          className="inline-flex w-fit text-sm font-medium text-[hsl(var(--dashboard-accent))] hover:underline"
        >
          Browse listings →
        </Link>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-border">
      {items.map((item) => {
        const preview = previewText(item);
        const isActive = activeThreadId === item.thread.id;
        return (
          <li key={item.thread.id} className={isActive ? 'bg-brand-primary/10' : undefined}>
            <button
              type="button"
              onClick={() => onSelect(item.thread.id)}
              className="w-full px-4 pt-3 pb-1.5 text-left hover:bg-muted/50"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="text-sm font-medium text-foreground">
                      {item.participant.displayName ?? 'User'}
                    </p>
                    {item.hasPriority && (
                      <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                        Priority
                      </span>
                    )}
                    <ChatVerificationBadge
                      verified={item.participant.verificationBadge}
                      role={item.participant.role}
                    />
                  </div>
                  <p className="mt-0.5 truncate text-xs font-medium text-foreground">
                    {item.listing.title}
                  </p>
                  {preview && (
                    <p className="mt-1 truncate text-xs text-muted-foreground">{preview}</p>
                  )}
                  {item.thread.isBlocked && (
                    <p className="mt-0.5 text-xs text-destructive">Blocked</p>
                  )}
                </div>
                {item.unreadCount > 0 && (
                  <span className="shrink-0 rounded-full bg-brand-primary px-2 py-0.5 text-xs text-white">
                    {item.unreadCount}
                  </span>
                )}
              </div>
            </button>
            <div className="px-4 pb-3">
              <Link
                href={buildListingPath(item.listing)}
                className="text-[11px] font-medium text-[hsl(var(--dashboard-accent))] hover:underline"
              >
                View listing →
              </Link>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
