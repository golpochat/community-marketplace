'use client';

import Link from 'next/link';

import type { ChatInboxItem, ChatMessage } from '@community-marketplace/types';
import { cn } from '@community-marketplace/ui';

import { ConversationList } from '@/components/chat/conversation-list';
import { ChatWindow } from '@/components/chat/chat-window';

interface ChatLayoutProps {
  inbox: ChatInboxItem[];
  activeThreadId?: string;
  messages: ChatMessage[];
  currentUserId: string;
  activeInboxItem?: ChatInboxItem;
  typingLabel?: string;
  threadHeader?: React.ReactNode;
  onSelectThread: (threadId: string | undefined) => void;
  onSend: (
    content: string,
    attachmentUrl?: string,
    platformPurchaseId?: string,
  ) => void | Promise<void>;
  onTyping?: () => void;
  onReportMessage?: (messageId: string) => void;
  onBlockConversation?: () => void;
}

export function ChatLayout({
  inbox,
  activeThreadId,
  messages,
  currentUserId,
  activeInboxItem,
  typingLabel,
  threadHeader,
  onSelectThread,
  onSend,
  onTyping,
  onReportMessage,
  onBlockConversation,
}: ChatLayoutProps) {
  const showInbox = !activeThreadId;
  const showThread = Boolean(activeThreadId);

  return (
    <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
      <div
        className={cn(
          'overflow-hidden rounded-xl border border-[hsl(var(--dashboard-sidebar-border))] bg-[hsl(var(--dashboard-topbar-bg))] shadow-sm',
          showInbox ? 'block' : 'hidden lg:block',
        )}
      >
        <ConversationList
          items={inbox}
          activeThreadId={activeThreadId}
          onSelect={(threadId) => onSelectThread(threadId)}
        />
      </div>

      {showThread ? (
        <div className="flex min-h-[min(32rem,70vh)] flex-col overflow-hidden rounded-xl border border-[hsl(var(--dashboard-sidebar-border))] bg-[hsl(var(--dashboard-topbar-bg))] shadow-sm lg:min-h-[32rem]">
          <button
            type="button"
            className="flex items-center gap-1 border-b border-[hsl(var(--dashboard-sidebar-border))] px-3 py-2 text-sm font-medium text-[hsl(var(--dashboard-accent))] lg:hidden"
            onClick={() => onSelectThread(undefined)}
          >
            <span aria-hidden>←</span>
            Conversations
          </button>
          <ChatWindow
            threadId={activeThreadId!}
            currentUserId={currentUserId}
            messages={messages}
            listing={activeInboxItem?.listing}
            participant={activeInboxItem?.participant}
            isBlocked={activeInboxItem?.thread.isBlocked}
            canSendPriority={activeInboxItem?.thread.buyerId === currentUserId}
            onSend={onSend}
            onTyping={onTyping}
            onReportMessage={onReportMessage}
            onBlockConversation={onBlockConversation}
            typingLabel={typingLabel}
            header={threadHeader}
          />
        </div>
      ) : (
        <div className="hidden h-[min(32rem,70vh)] flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-[hsl(var(--dashboard-sidebar-border))] px-6 text-center lg:flex lg:h-[32rem]">
          {inbox.length > 0 ? (
            <>
              <p className="text-sm font-medium text-[hsl(var(--dashboard-main-fg))]">
                Select a conversation
              </p>
              <p className="max-w-sm text-sm text-[hsl(var(--dashboard-sidebar-muted))]">
                Open a thread to see the full message history and a link to the listing you’re
                discussing.
              </p>
            </>
          ) : (
            <>
              <p className="text-sm font-medium text-[hsl(var(--dashboard-main-fg))]">
                Your messages will show up here
              </p>
              <p className="max-w-sm text-sm text-[hsl(var(--dashboard-sidebar-muted))]">
                Each conversation keeps its history and stays tied to one listing so you always
                know what you’re talking about.
              </p>
              <Link
                href="/listings"
                className="text-sm font-medium text-[hsl(var(--dashboard-accent))] hover:underline"
              >
                Browse listings →
              </Link>
            </>
          )}
        </div>
      )}
    </div>
  );
}
