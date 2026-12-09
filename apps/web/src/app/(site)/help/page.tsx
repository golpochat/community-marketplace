import { publicPageMetadata } from '@/lib/seo/canonical';
import { HELP_FAQ_ITEMS } from '@/lib/seo/help-faq';

import { ContentPageShell } from '@/components/public/content-page-shell';
import { FaqJsonLd } from '@/components/seo/faq-json-ld';

export const metadata = publicPageMetadata({
  title: 'Help Centre',
  description: 'Answers to common questions about buying, selling, and staying safe on SellNearby.',
  path: '/help',
});

export default function HelpPage() {
  return (
    <>
      <FaqJsonLd />
      <ContentPageShell
        title="Help centre"
        subtitle="Find answers to common questions about buying and selling."
      >
        <dl className="space-y-8">
          {HELP_FAQ_ITEMS.map((item) => (
            <div key={item.question}>
              <dt className="text-lg font-semibold text-foreground">{item.question}</dt>
              <dd className="mt-2 text-foreground/80">{item.answer}</dd>
            </div>
          ))}
        </dl>
      </ContentPageShell>
    </>
  );
}
