'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import type { BuyerTrustProfile, ChatInboxItem, ChatMessage } from '@community-marketplace/types';

import { BlockConversationModal } from '@/components/chat/block-conversation-modal';
import { ReportMessageModal } from '@/components/chat/report-message-modal';
import { DashboardRefreshButton } from '@/components/dashboard/dashboard-refresh-button';
import { ChatLayout } from '@/components/layout/chat-layout';
import { BuyerTrustBadges } from '@/components/trust/buyer-trust-badges';
import { useChatSocket } from '@/hooks/use-chat-socket';
import { chatService } from '@/services/chat.service';
import { trustService } from '@/services/trust.service';
import {
  canInitiateListingThreadAsBuyer,
  type MarketplaceChatRole,
} from '@/lib/marketplace-messaging';

function dedupeMessages(messages: ChatMessage[]): ChatMessage[] {
  const seen = new Set<string>();
  return messages.filter((message) => {
    if (seen.has(message.id)) return false;
    seen.add(message.id);
    return true;
  });
}

interface ChatPageClientProps {
  currentUserId: string;
  accessToken?: string;
  role: MarketplaceChatRole;
  listingId?: string;
  sellerId?: string;
  initialThreadId?: string;
}

export function ChatPageClient({
  currentUserId,
  accessToken,
  role,
  listingId,
  sellerId,
  initialThreadId,
}: ChatPageClientProps) {
  const [inbox, setInbox] = useState<ChatInboxItem[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string | undefined>(initialThreadId);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [typingLabel, setTypingLabel] = useState<string>();
  const [threadError, setThreadError] = useState<string | null>(null);
  const [buyerTrust, setBuyerTrust] = useState<BuyerTrustProfile | null>(null);
  const [reportMessageId, setReportMessageId] = useState<string | null>(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [blockModalOpen, setBlockModalOpen] = useState(false);
  const [blockLoading, setBlockLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const activeThreadIdRef = useRef(activeThreadId);
  const autoThreadHandled = useRef(false);
  const typingClearTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  activeThreadIdRef.current = activeThreadId;

  useEffect(() => {
    return () => {
      if (typingClearTimeoutRef.current) {
        clearTimeout(typingClearTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    setTypingLabel(undefined);
    if (typingClearTimeoutRef.current) {
      clearTimeout(typingClearTimeoutRef.current);
      typingClearTimeoutRef.current = null;
    }
  }, [activeThreadId]);

  const loadInbox = useCallback(async () => {
    const result = await chatService.getInbox();
    const items = Array.isArray(result.data) ? result.data : [];
    setInbox(items);
    return items;
  }, []);

  const refreshMessages = useCallback(async () => {
    setRefreshing(true);
    setThreadError(null);
    try {
      await loadInbox();
      const threadId = activeThreadIdRef.current;
      if (!threadId) return;
      const res = await chatService.getMessages(threadId);
      setMessages(Array.isArray(res.data) ? dedupeMessages(res.data) : []);
      void chatService.markRead(threadId);
    } catch (err) {
      setThreadError(
        err instanceof Error ? err.message : 'Failed to refresh messages',
      );
    } finally {
      setRefreshing(false);
    }
  }, [loadInbox]);

  useEffect(() => {
    void loadInbox().then((items) => {
      setActiveThreadId((current) => {
        if (current) {
          const stillExists = items.some((item) => item.thread.id === current);
          if (stillExists) return current;
        }
        if (initialThreadId) {
          const fromLink = items.find((item) => item.thread.id === initialThreadId);
          if (fromLink) return fromLink.thread.id;
        }
        if (!current && items[0]) {
          return items[0].thread.id;
        }
        return current;
      });
    });
  }, [loadInbox, initialThreadId]);

  useEffect(() => {
    if (!listingId || autoThreadHandled.current) return;
    autoThreadHandled.current = true;

    async function openListingThread() {
      setThreadError(null);
      try {
        const existing = await chatService.getThreadByListing(listingId!);
        if (existing?.id) {
          setActiveThreadId(existing.id);
          await loadInbox();
          return;
        }

        if (canInitiateListingThreadAsBuyer(role, currentUserId, sellerId ?? '')) {
          const created = await chatService.createThread(listingId!, sellerId!);
          if (created?.id) {
            setActiveThreadId(created.id);
            await loadInbox();
          }
          return;
        }

        const items = await loadInbox();
        const match = items.find((item) => item.thread.listingId === listingId);
        if (match) {
          setActiveThreadId(match.thread.id);
        }
      } catch (err) {
        setThreadError(err instanceof Error ? err.message : 'Failed to open conversation');
      }
    }

    void openListingThread();
  }, [listingId, sellerId, role, loadInbox]);

  useEffect(() => {
    if (!activeThreadId) return;
    void chatService.getMessages(activeThreadId).then((res) => {
      setMessages(
        Array.isArray(res.data) ? dedupeMessages(res.data) : [],
      );
      void chatService.markRead(activeThreadId);
    });
  }, [activeThreadId]);

  const activeInboxItem = useMemo(
    () => inbox.find((item) => item.thread.id === activeThreadId),
    [inbox, activeThreadId],
  );

  useEffect(() => {
    if (role !== 'SELLER' || !activeInboxItem?.thread.buyerId) {
      setBuyerTrust(null);
      return;
    }
    let cancelled = false;
    void trustService
      .getBuyerTrustForSeller(activeInboxItem.thread.buyerId)
      .then((profile) => {
        if (!cancelled) setBuyerTrust(profile);
      })
      .catch(() => {
        if (!cancelled) setBuyerTrust(null);
      });
    return () => {
      cancelled = true;
    };
  }, [role, activeInboxItem?.thread.buyerId]);

  const handleMessage = useCallback((message: ChatMessage) => {
    if (message.threadId !== activeThreadIdRef.current) {
      void loadInbox();
      return;
    }
    setMessages((prev) =>
      prev.some((m) => m.id === message.id) ? prev : [...prev, message],
    );
    void loadInbox();
    void chatService.markRead(message.threadId, [message.id]);
  }, [loadInbox]);

  const handleTyping = useCallback(
    ({ userId }: { userId: string; event: string }) => {
      // Never show your own typing indicator.
      if (userId === currentUserId) return;

      const name = activeInboxItem?.participant.displayName?.trim();
      setTypingLabel(name ? `${name} is typing…` : 'Someone is typing…');

      if (typingClearTimeoutRef.current) {
        clearTimeout(typingClearTimeoutRef.current);
      }
      typingClearTimeoutRef.current = setTimeout(() => {
        setTypingLabel(undefined);
        typingClearTimeoutRef.current = null;
      }, 2000);
    },
    [currentUserId, activeInboxItem?.participant.displayName],
  );

  const handleReadReceipt = useCallback(
    ({ readerId, messageIds }: { readerId: string; messageIds: string[] }) => {
      if (readerId === currentUserId) return;
      setMessages((prev) =>
        prev.map((m) =>
          messageIds.includes(m.id)
            ? { ...m, readBy: [...new Set([...m.readBy, readerId])] }
            : m,
        ),
      );
    },
    [currentUserId],
  );

  const { sendTyping } = useChatSocket({
    threadId: activeThreadId,
    token: accessToken,
    onMessage: handleMessage,
    onTyping: handleTyping,
    onReadReceipt: handleReadReceipt,
  });

  const handleSend = async (
    content: string,
    attachmentUrl?: string,
    platformPurchaseId?: string,
  ) => {
    if (!activeThreadId) return;
    try {
      const sent = await chatService.sendMessage(
        activeThreadId,
        content,
        attachmentUrl ? 'image' : 'text',
        attachmentUrl,
        platformPurchaseId,
      );
      setMessages((prev) =>
        prev.some((m) => m.id === sent.id) ? prev : [...prev, sent],
      );
      void loadInbox();
    } catch (err) {
      setThreadError(err instanceof Error ? err.message : 'Failed to send message');
    }
  };

  const handleReportSubmit = async (reason: string) => {
    if (!reportMessageId) return;
    setReportLoading(true);
    try {
      await chatService.reportMessage(reportMessageId, reason);
      setReportMessageId(null);
    } catch (err) {
      setThreadError(err instanceof Error ? err.message : 'Failed to report message');
    } finally {
      setReportLoading(false);
    }
  };

  const handleBlockConfirm = async () => {
    if (!activeThreadId) return;
    setBlockLoading(true);
    try {
      await chatService.blockConversation(activeThreadId);
      setBlockModalOpen(false);
      await loadInbox();
    } catch (err) {
      setThreadError(err instanceof Error ? err.message : 'Failed to block conversation');
    } finally {
      setBlockLoading(false);
    }
  };

  const handleTypingInput = () => {
    const thread = activeInboxItem?.thread;
    if (!thread) {
      sendTyping(role === 'SELLER' ? 'seller_typing' : 'buyer_typing');
      return;
    }
    // Emit based on thread membership, not the page/account role label.
    sendTyping(thread.sellerId === currentUserId ? 'seller_typing' : 'buyer_typing');
  };

  const threadHeader =
    role === 'SELLER' && buyerTrust ? (
      <div className="space-y-2">
        <p className="text-sm font-medium text-foreground">
          {activeInboxItem?.participant.displayName ?? 'Buyer'}
        </p>
        <BuyerTrustBadges
          phoneVerified={buyerTrust.phoneVerified}
          completedTransactions={buyerTrust.completedTransactions}
          hasDisputes={buyerTrust.hasDisputes}
          isCommunityMember={buyerTrust.isCommunityMember}
          averageRating={buyerTrust.averageRating}
          reviewCount={buyerTrust.reviewCount}
        />
      </div>
    ) : undefined;

  return (
    <>
      <div className="mb-4 flex justify-end">
        <DashboardRefreshButton
          onClick={() => void refreshMessages()}
          refreshing={refreshing}
          label="Refresh messages"
        />
      </div>
      {threadError && (
        <p className="mb-4 rounded-lg border border-destructive/20 bg-destructive/10 px-4 py-2 text-sm text-destructive">
          {threadError}
        </p>
      )}
      <ChatLayout
      inbox={inbox}
      activeThreadId={activeThreadId}
      activeInboxItem={activeInboxItem}
      messages={messages}
      currentUserId={currentUserId}
      typingLabel={typingLabel}
      threadHeader={threadHeader}
      onSelectThread={setActiveThreadId}
      onSend={handleSend}
      onTyping={handleTypingInput}
      onReportMessage={setReportMessageId}
      onBlockConversation={() => setBlockModalOpen(true)}
    />
      <ReportMessageModal
        open={reportMessageId != null}
        loading={reportLoading}
        onSubmit={handleReportSubmit}
        onClose={() => setReportMessageId(null)}
      />
      <BlockConversationModal
        open={blockModalOpen}
        participantName={activeInboxItem?.participant.displayName}
        loading={blockLoading}
        onConfirm={handleBlockConfirm}
        onClose={() => setBlockModalOpen(false)}
      />
    </>
  );
}
