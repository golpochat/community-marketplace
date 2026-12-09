import Link from 'next/link';

import { Button } from '@community-marketplace/ui';

interface ContentPageShellProps {
  title: string;
  subtitle?: string;
  /** Page-specific CTA row — rendered outside prose styles so button labels stay visible. */
  actions?: React.ReactNode;
  /** When false, pages with their own `actions` should set this to avoid duplicate footer buttons. */
  showFooterActions?: boolean;
  children: React.ReactNode;
}

const proseLinkStyles =
  '[&_p_a]:text-primary [&_li_a]:text-primary [&_h2_a]:text-primary [&_article_a]:text-primary';

export function ContentPageShell({
  title,
  subtitle,
  actions,
  showFooterActions = true,
  children,
}: ContentPageShellProps) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-h1 text-foreground">{title}</h1>
      {subtitle && <p className="mt-3 text-base text-muted-foreground">{subtitle}</p>}
      <div
        className={`mt-8 max-w-none space-y-4 text-base leading-relaxed text-muted-foreground ${proseLinkStyles} [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:text-foreground [&_h3]:text-foreground [&_strong]:text-foreground`}
      >
        {children}
      </div>
      {actions ? <div className="mt-10 flex flex-wrap gap-3">{actions}</div> : null}
      {showFooterActions && (
        <div className="mt-10 flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/listings">Browse listings</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/safety">Safety &amp; scam protection</Link>
          </Button>
        </div>
      )}
    </div>
  );
}
