/** Seeded concierge-aligned outreach templates (GTM-safe copy). */

export const OUTREACH_SYSTEM_TEMPLATES = [
  {
    name: 'Local seller invite',
    subject: '{{firstName}}, try SellNearby for your next Dublin sale',
    bodyHtml: `<p>Hi {{firstName}},</p>
<p>I'm running a small Dublin pilot on <strong>SellNearby</strong> — free to list, with optional card checkout so buyers get a receipt.</p>
<p>We'll help you verify, set up payouts, and get a first listing live. Cash collection still works in chat if you prefer.</p>
<ul>
<li>Free to list</li>
<li>Card checkout with a receipt for buyers</li>
<li>Your first successful card sale has no seller service fee</li>
<li>Verified sellers get a lower ongoing rate than the standard rate</li>
</ul>
<p>If you're selling furniture, kids kit, or small electronics this week, I'd love to help you list on SellNearby.</p>
<p>Happy to answer any questions — just reply to this email.</p>`,
    bodyText: `Hi {{firstName}},

I'm running a small Dublin pilot on SellNearby — free to list, with optional card checkout so buyers get a receipt.

We'll help you verify, set up payouts, and get a first listing live. Cash collection still works in chat if you prefer.

- Free to list
- Card checkout with a receipt for buyers
- Your first successful card sale has no seller service fee
- Verified sellers get a lower ongoing rate than the standard rate

If you're selling furniture, kids kit, or small electronics this week, I'd love to help you list on SellNearby.

Happy to answer any questions — just reply to this email.`,
  },
  {
    name: 'Small business invite',
    subject: 'A simpler way for {{businessName}} to sell locally',
    bodyHtml: `<p>Hi {{firstName}},</p>
<p>I wanted to introduce <strong>SellNearby</strong> for {{businessName}} — a local Irish marketplace where small businesses can list for free and offer buyers a safer card-pay option.</p>
<p>What you get:</p>
<ul>
<li>Free listings and your own storefront link</li>
<li>Optional card checkout (Stripe Connect) so buyers get a receipt</li>
<li>Chat for cash/collection deals when that fits better</li>
<li>First successful card sale at 0% seller service fee, then a verified rate lower than the standard rate</li>
</ul>
<p>We're onboarding a small set of local businesses in Dublin right now and can walk you through verification and payouts personally.</p>
<p>Interested in listing a few items this week? Reply and I'll help you get set up.</p>`,
    bodyText: `Hi {{firstName}},

I wanted to introduce SellNearby for {{businessName}} — a local Irish marketplace where small businesses can list for free and offer buyers a safer card-pay option.

What you get:
- Free listings and your own storefront link
- Optional card checkout (Stripe Connect) so buyers get a receipt
- Chat for cash/collection deals when that fits better
- First successful card sale at 0% seller service fee, then a verified rate lower than the standard rate

We're onboarding a small set of local businesses in Dublin right now and can walk you through verification and payouts personally.

Interested in listing a few items this week? Reply and I'll help you get set up.`,
  },
  {
    name: 'Dealer soft invite',
    subject: '{{businessName}}: invite to SellNearby (local pilot)',
    bodyHtml: `<p>Hi {{firstName}},</p>
<p>I'm reaching out about <strong>SellNearby</strong>, a local Irish marketplace for verified sellers who want card checkout with a buyer receipt — alongside normal chat for cash deals.</p>
<p>For {{businessName}}, the useful bits today are:</p>
<ul>
<li>Free to list and share a clean storefront URL</li>
<li>Optional card payments via Stripe Connect</li>
<li>Hands-on onboarding for verification and payouts</li>
<li>First successful card sale with no seller service fee</li>
</ul>
<p>We're running a focused Dublin pilot and keeping the niche tight for now. If you'd like a short walkthrough of how SellNearby works for local dealers and small businesses, reply to this email and we'll set a time.</p>`,
    bodyText: `Hi {{firstName}},

I'm reaching out about SellNearby, a local Irish marketplace for verified sellers who want card checkout with a buyer receipt — alongside normal chat for cash deals.

For {{businessName}}, the useful bits today are:
- Free to list and share a clean storefront URL
- Optional card payments via Stripe Connect
- Hands-on onboarding for verification and payouts
- First successful card sale with no seller service fee

We're running a focused Dublin pilot and keeping the niche tight for now. If you'd like a short walkthrough of how SellNearby works for local dealers and small businesses, reply to this email and we'll set a time.`,
  },
] as const;
