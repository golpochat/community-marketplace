import type { Metadata } from 'next';

import { NOINDEX_ROBOTS } from '@/lib/seo/constants';

export const metadata: Metadata = {
  robots: NOINDEX_ROBOTS,
};

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-md px-4 py-12 sm:py-16">{children}</div>
  );
}
