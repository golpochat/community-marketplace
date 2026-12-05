'use client';

import { PageHeader } from '@community-marketplace/ui-dashboard';

import { AccountChatLayout } from '@/components/account/account-chat-layout';

export default function AccountMessagesPage() {
  return (
    <>
      <PageHeader
        title="Messages"
        description="Chat history stays with each conversation, linked to the listing you’re discussing."
      />
      <AccountChatLayout />
    </>
  );
}
