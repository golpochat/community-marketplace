#!/usr/bin/env ts-node
/**
 * Scoped marketplace commerce wipe for closed-pilot reset.
 *
 * Keeps: SUPER_ADMIN / ADMIN (plus KEEP_EMAILS), roles, categories,
 * platform settings, monetization catalog, notification templates.
 * Deletes: buyers/sellers, listings, payments, refunds, chat, disputes, etc.
 *
 * Usage:
 *   DRY_RUN=1 pnpm exec ts-node -P tsconfig.scripts.json scripts/clean-marketplace-commerce.ts
 *   CONFIRM=DELETE_MARKETPLACE_COMMERCE pnpm exec ts-node -P tsconfig.scripts.json scripts/clean-marketplace-commerce.ts
 *
 * Optional: KEEP_EMAILS=you@sellnearby.ie,ops@sellnearby.ie
 */

import { ensureApiEnv } from './load-api-env';

ensureApiEnv();

import { PrismaClient } from '../generated/prisma';

import { cleanMarketplaceCommerce } from '../src/database/clean-marketplace-commerce';

async function main(): Promise<void> {
  const dryRun = process.env.DRY_RUN === '1';
  const confirm = process.env.CONFIRM === 'DELETE_MARKETPLACE_COMMERCE';
  const nodeEnv = process.env.NODE_ENV ?? 'development';

  if (!dryRun && nodeEnv === 'production' && !confirm) {
    console.error(
      '[clean-marketplace-commerce] Refusing production wipe without CONFIRM=DELETE_MARKETPLACE_COMMERCE (or DRY_RUN=1).',
    );
    process.exit(1);
  }

  if (!dryRun && !confirm && nodeEnv !== 'production') {
    console.error(
      '[clean-marketplace-commerce] Set DRY_RUN=1 to preview, or CONFIRM=DELETE_MARKETPLACE_COMMERCE to apply.',
    );
    process.exit(1);
  }

  const prisma = new PrismaClient();
  try {
    const result = await cleanMarketplaceCommerce(prisma, { dryRun });
    console.log(
      `[clean-marketplace-commerce] ${dryRun ? 'DRY RUN' : 'APPLIED'}`,
      JSON.stringify(result, null, 2),
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error('[clean-marketplace-commerce] Failed:', error);
  process.exit(1);
});
