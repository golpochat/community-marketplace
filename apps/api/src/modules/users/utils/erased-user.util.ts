import type { Prisma } from '@prisma/client';

/** Email domain used when an account is anonymized (GDPR / ops erase). */
export const ERASED_EMAIL_SUFFIX = '@deleted.sellnearby.invalid';

/**
 * Hide soft-erased accounts from admin queues and marketplace user lists.
 * Rows stay in the DB for audit / payment retention.
 */
export function excludeErasedUsers(): Prisma.UserWhereInput {
  return {
    NOT: {
      OR: [
        { settings: { is: { deletionRequestedAt: { not: null } } } },
        { email: { endsWith: ERASED_EMAIL_SUFFIX } },
      ],
    },
  };
}
