# Feature catalog

> **As of:** 2026-11-29 · **Version:** 0.1.0 (pre-1.0)  
> **Live host:** [sellnearby.ie](https://sellnearby.ie) and `api.sellnearby.ie` (Docker Compose on an OVH VPS).  
> **Readiness (what is still manual):** [launch checklist](../product/launch-checklist.md) · **What is next:** [roadmap](../product/roadmap.md)

This page lists what the codebase does today. Linked specs below describe the original module contracts and can omit later work. When they disagree with this catalog, this catalog wins.

Ops setup is separate from code. Stripe live keys, solicitor sign-off, and a confirmed €1–€5 card purchase are still launch-checklist items.

---

## Marketplace

| Feature | What members get |
|---------|------------------|
| Browse | Homepage, category pages, pagination, saved listings |
| Categories | Ten pilot categories: Electronics, Furniture, Clothing, Sports & Outdoors, Home & Garden, Vehicles, Services, Other, **Mum & Baby**, **Freebies**. Perfumes and Supplements are not in the browse seed. The full blueprint tree is not migrated. |
| Listings | Create, edit, images, condition, price, location. Drafts and rejected listings can be deleted. Published listings are paused or ended, not deleted, until verification unlocks unlimited publishing. |
| Lifecycle | Draft, pending review, active, reserved, paused, sold, ended, plus moderation states. Expiry and renew jobs run in the worker. |
| Vehicles | Separate vehicle listing form |
| Storefronts | Public `/store/[slug]`. One free store before verification; paid extra slots after. |
| Shop shelf | Five free live listings on the primary store, three on an extra store. Over-cap listings use **Keep Live** (7-day €1.99 / 30-day €4.99). |
| Reserve | Free hold for an ID-verified member after the seller approves. Seller sets 4, 12, or 24 hours (default 12). |
| Reviews | Buyer and seller reviews |
| Share | Short links and share analytics |
| Search | Meilisearch full-text, boosted/featured ranking, auto-index, admin reindex. Facets and autocomplete are partial. |

## Accounts and trust

| Feature | What members get |
|---------|------------------|
| Register | Phone OTP, then name and email. No user row until registration completes. Activation email creates the account. |
| Login | OTP for members. Password for provisioned accounts (seeded operators). |
| Sessions | 15-minute access JWT, rotating 7-day refresh token, httpOnly cookie |
| Profile | Name, avatar, bio, location. Avatars go to R2 (local upload fallback in dev). |
| Unified account | `MEMBER` uses `/account`. Legacy `BUYER` and `SELLER` use the same chrome. |
| Verification | ID documents, admin queue, verified badge, 8% card fee after approval, fast-track (€2.99) |
| Safety copy | Public Terms, Privacy, Cookies, Safety, Community rules, and `/policies/prohibited-items`. Terms and Privacy are solicitor-ready drafts, not signed off. |
| Haram enforcement | Phases A–D and F: hard/soft keywords, category review flags, image filename heuristics, public policy link, structured API codes. Vision classification (Phase E) is not built. |
| Reports | Members report listings, users, and messages. Admins resolve, dismiss, ban, and handle appeals in the admin queue. |
| Fraud | Payment caps, self-purchase block, admin fraud tools |
| GDPR | Self-serve deactivate and anonymize, plus `GET /users/me/data-export`. Cookie banner when analytics env is set. |
| PWA | Installable web app and offline shell |

## Commerce

| Feature | What members get |
|---------|------------------|
| Card checkout | Stripe Checkout. Optional. Listing is free. When the listing has delivery options, the buyer picks one; checkout charges item + delivery, and the seller service fee applies to the item only. |
| Buy now gate | Buy now stays disabled with **Card pay unavailable** until the seller’s Stripe Connect account can take charges and onboarding is complete. Chat still works. |
| Delivery at checkout | Buyer selects collection or a delivery option on Buy now. Receipt email and PDF show Item / Delivery / Total. |
| Connect | Seller Express onboarding, status on Earnings, nudge when a listing is €50 or more and payouts are not ready |
| Seller service fee | 10% default, 8% for verified sellers, admin override per seller. **First successful card sale is 0%.** Cash or collection arranged in chat has no seller service fee. |
| Cashback | 1.5% SellNearby Credit on card payments (minimum order €5, per-order and monthly caps). Card only. |
| Receipts | Payment receipt email and PDF with item/delivery breakdown, plus in-app purchase history |
| Not escrow | Card payments get a receipt and a 48-hour dispute review. Cash collection is at the members’ own risk. |
| Disputes | Buyer and seller dispute threads. Staff resolve in admin. Resolving a dispute does not refund the card; a refund is a separate approval. Playbook: [dispute-refund-playbook](../runbooks/dispute-refund-playbook.md). |
| Sale close | Marking sold asks how it sold (card, cash/collection, off-platform, other). Admin dashboard shows a 7-day card vs leaked mix. |
| Refunds | Admin approve path and Stripe refund (`refund_payment` or `manage_payments`). Webhooks cover payment success, refunds, and disputes. |
| Statements | Account statements and a paid buyer statement (€0.99) |

Wallet balance cannot be mixed into a listing card payment. Apple Pay, Google Pay, and bank transfer are not in v1.

## Monetization

Prices below are the code defaults in EUR. Admins can change them. Platform-purchase coupons (percent or fixed) apply to these SKUs only, never to the seller service fee, and do not stack with the first-boost or Growth Pack discount.

| SKU | Default price | Notes |
|-----|---------------|--------|
| Boost 7 days | €1.99 | Ranking bump and badge. First boost promo is 50% off. |
| Boost 30 days | €4.99 | Same |
| Featured homepage | €2.99 | Capped slots, expiry job. Card only (no credit mix). |
| Featured category | €1.99 | Capped slots |
| Featured storefront | €2.99 | Homepage strip |
| Fast-track verification | €2.99 | Priority in the review queue |
| Store slot 2 or 3 | €4.99 each | Extra storefront after verification |
| Store bundle (3) | €7.99 | |
| Keep Live 7 / 30 days | €1.99 / €4.99 | Stay live above the free shelf |
| Growth Pack | €6.99 | €5 credit and 25% boost discount |
| AI credit packs | €1.99 / €4.99 / €9.99 | €2 / €5 / €10 credit |
| Priority message | €0.49 | Buyer-only, 24 hours, one in-progress payment per conversation |
| Early cashback unlock | €0.99 | |
| Buyer statement | €0.99 | |

SellNearby Credit (cashback and packs) spends on platform SKUs. It is not a cash-out balance.

Display ads are an admin campaign tool: homepage leaderboard, browse sidebar, and search inline, with impression and click counts. Payment stays offline. The system is off until ads are enabled in settings. Advertiser self-serve is not built.

Urgent badge, auto-refresh, buyer protection add-on, and Starter / Pro / Premium packages are not built.

## AI Marketing Hub

Pilot-ready on listing create/edit and `/account/marketing`, behind an admin publish switch (`aiMarketingEnabled`, default off) and `AI_MARKETING_ENABLED`.

- Credit-metered copy and image tools. Ten free units a month by default.
- Text uses OpenAI, with Anthropic as fallback. Background removal uses remove.bg, with a Sharp fallback outside production.
- Price suggestion and posting-time guidance are free.
- Credit top-ups, Growth Pack, and boost handoff are live.
- Video templates and demand forecast are deferred.

## Notifications and email

| Channel | Status |
|---------|--------|
| In-app | Bell, read state, verification nudges, payment events |
| Email | Default provider is **Brevo**. SendGrid and Amazon SES adapters exist. Delivery still depends on prod keys and domain authentication. |
| Push | Firebase Cloud Messaging is stubbed. Do not treat push as production-ready. |

## Admin and operations

`apps/web` serves `/admin` and `/super-admin`. `apps/admin` is deprecated.

Operators can manage users, listings, categories, title reviews, message moderation, reports, fraud, disputes, seller verification, monetization (fees, cashback, SKU prices, coupons, ledger), finance, notifications, invitations, platform settings, and search reindex. Actions go to the audit log. Super-admin can delegate scoped RBAC.

Health: `/api/health/live`, `/api/health/ready`, `/api/health/queues`. Metrics: `/api/metrics` with a scrape token. Logs are Pino JSON. OpenTelemetry is optional and not fully wired. Sentry is not integrated.

Background jobs: listing expiry, reserve expiry, boost expiry, featured expiry, cashback unlock, fast-track overdue, search indexing, Stripe webhook fulfillment.

## Public content and SEO

Phases 0–4 are **live** on `sellnearby.ie`: robots, sitemap, canonicals, listing and store metadata, category and county landing pages, guides, success stories, JSON-LD, `llms.txt`, and listing Open Graph images. Maturity: solid mid-market / near-enterprise technical SEO — **not** full enterprise.

Open gaps: Search Console / Bing / GA4 (manual — [seo-search-console.md](../runbooks/seo-search-console.md)), listing gallery still `BrandMediaImage` (not `next/image`), off-page authority not started. Store URLs are included in the sitemap when stores have active listings. See [seo-audit](../product/seo-audit.md) (Part 12) and [seo-operations](../product/seo-operations.md).

## Explicitly not built

- Vision image classification
- Full blueprint category tree
- Listing checkout paid with wallet credit, or wallet plus card
- Buyer protection SKU (legal gate)
- Seller Starter / Pro / Premium bundles
- Urgent badge and auto-refresh
- Advertiser self-serve portal and in-app ad checkout
- Apple Pay, Google Pay, bank transfer
- Native iOS / Android apps
- Passkeys and social login
- Public status page, Sentry, and proven load-test numbers

---

## Module specs

Each spec follows: requirements, flows, edge cases, acceptance criteria. Prefer this catalog for anything shipped after July 2026.

| Feature | Document | API |
|---------|----------|-----|
| Authentication | [authentication.md](./authentication.md) | [auth.md](../api/auth.md) |
| RBAC | [rbac.md](./rbac.md) | [admin.md](../api/admin.md) |
| Users | [users.md](./users.md) | [users.md](../api/users.md) |
| Listings | [listings.md](./listings.md) | [listings.md](../api/listings.md) |
| Chat | [chat.md](./chat.md) | [chat.md](../api/chat.md) |
| Payments | [payments.md](./payments.md) | [payments.md](../api/payments.md) |
| Notifications | [notifications.md](./notifications.md) | [notifications.md](../api/notifications.md) |
| Search | [search.md](./search.md) | [search.md](../api/search.md) |
| Moderation | [moderation.md](./moderation.md) | [moderation.md](../api/moderation.md) |
| Admin Panel | [admin-panel.md](./admin-panel.md) | [admin.md](../api/admin.md) |

Product specs for later surfaces: [AI Marketing Hub](../product/ai-marketing-hub.md), [storefront model](../product/storefront-model.md), [listing reserve](../product/listing-reserve.md), [display ads](../product/display-ads-admin-campaigns.md), [haram enforcement](../product/haram-enforcement-roadmap.md), [monetization](../product/monetization.md).

## Document template

Every feature spec includes:

1. **Functional requirements** — what the system must do
2. **Non-functional requirements** — performance, security, availability
3. **User flows** — Mermaid diagrams
4. **Edge cases** — failure modes and handling
5. **Acceptance criteria** — testable checklist
