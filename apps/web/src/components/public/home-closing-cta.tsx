import Link from 'next/link';

import { Button } from '@community-marketplace/ui';

import { WEB_APP_ROUTES } from '@/lib/rbac-routes';

export function HomeClosingCta() {
  return (
    <section className="border-t border-border/60 bg-primary/[0.06] py-14">
      <div className="mx-auto flex max-w-3xl flex-col items-center gap-5 px-4 text-center sm:px-6 lg:px-8">
        <h2 className="text-section-title">Ready to trade with neighbours nearby?</h2>
        <p className="text-body max-w-xl">
          Join free, list in minutes, and keep deals local. We&apos;re new — help the community grow.
        </p>
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
          <Link href={WEB_APP_ROUTES.register}>
            <Button size="lg" className="h-12 w-full px-8 text-base shadow-brand-md sm:w-auto">
              Join free
            </Button>
          </Link>
          <Link href={WEB_APP_ROUTES.registerSeller}>
            <span className="btn-brand-accent inline-flex h-12 w-full items-center justify-center px-8 text-base sm:w-auto">
              List an item
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}
