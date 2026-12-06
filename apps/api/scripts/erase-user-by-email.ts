#!/usr/bin/env ts-node
/**
 * Demote + anonymize one user so their email/phone can re-register.
 *
 * Usage:
 *   DRY_RUN=1 TARGET_EMAIL=user@example.com pnpm exec ts-node -P tsconfig.scripts.json scripts/erase-user-by-email.ts
 *   CONFIRM=ERASE_USER TARGET_EMAIL=user@example.com pnpm exec ts-node -P tsconfig.scripts.json scripts/erase-user-by-email.ts
 */

import { ensureApiEnv } from './load-api-env';

ensureApiEnv();

import { PrismaClient } from '../generated/prisma';

import { eraseUserByEmail } from '../src/database/erase-user-by-email';

async function main(): Promise<void> {
  const dryRun = process.env.DRY_RUN === '1';
  const confirm = process.env.CONFIRM === 'ERASE_USER';
  const targetEmail = process.env.TARGET_EMAIL ?? '';
  const nodeEnv = process.env.NODE_ENV ?? 'development';

  if (!targetEmail.trim()) {
    console.error('[erase-user-by-email] Set TARGET_EMAIL=someone@example.com');
    process.exit(1);
  }

  if (!dryRun && nodeEnv === 'production' && !confirm) {
    console.error(
      '[erase-user-by-email] Refusing production erase without CONFIRM=ERASE_USER (or DRY_RUN=1).',
    );
    process.exit(1);
  }

  if (!dryRun && !confirm && nodeEnv !== 'production') {
    console.error(
      '[erase-user-by-email] Set DRY_RUN=1 to preview, or CONFIRM=ERASE_USER to apply.',
    );
    process.exit(1);
  }

  const prisma = new PrismaClient();
  try {
    const result = await eraseUserByEmail(prisma, { email: targetEmail, dryRun });
    console.log(
      `[erase-user-by-email] ${dryRun ? 'DRY RUN' : 'APPLIED'}`,
      JSON.stringify(result, null, 2),
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error('[erase-user-by-email] Failed:', error);
  process.exit(1);
});
