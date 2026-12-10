# Product Roadmap

> **Status:** Living roadmap · **Last updated:** 2026-12-10  
> **Shipped catalog:** [features/README.md](../features/README.md)  
> **Canonical monetization detail:** [master-blueprint-v1.md](./master-blueprint-v1.md) (§4 · §12 bootstrap execution · Appendix D)  
> **Launch readiness:** [launch-checklist.md](./launch-checklist.md)

Timeline below reflects **what is shipped in code** vs **what remains planned**. Calendar quarters are indicative, not commitments.

**Canonical growth stance:** **Bootstrap** — solo · **€30–€50/month** marketing · Year-1 revenue **€3k–€15k** · **ops cash BEP ~3–8 months** then reinvest ([§12.13](./master-blueprint-v1.md#1213-break-even--reinvest-rules)) · €95k ~**24–36 months**. Execute: [§12](./master-blueprint-v1.md#12-year-1-execution-plan) and the [Path A checklist](../runbooks/path-a-bep-checklist.md).

**Where the product is:** the closed pilot host is already public at `https://sellnearby.ie` (Compose on OVH). Open Ireland launch is still Path B. December 2026 is the intended public window, not a completed launch.

## Shipped (through 2026-11-25)

- [x] Monorepo (pnpm) · NestJS API · Next.js `apps/web` (marketplace + `/admin` + `/super-admin`)
- [x] Prisma + migrations · Docker Compose (local + OVH production host) · Traefik / optional K8s scaffolding
- [x] Auth: phone OTP register, email activate, JWT sessions, OTP login, password reset
- [x] Listings lifecycle · ten pilot categories (Mum & Baby, Freebies) · Meilisearch · chat (REST + WebSocket)
- [x] Stripe Connect + card checkout · Buy now blocked until charges and onboarding are complete
- [x] Seller service fee 10% / 8% verified / **0% first successful card sale** · no fee on cash or collection · 1.5% card cashback
- [x] Disputes, separate staff refunds, sale-close channel, 7-day card vs leaked mix
- [x] Unified `/account` hub (MEMBER / BUYER / SELLER)
- [x] Storefront model · shop shelf · Keep Live · listing reserve · SEO Phases 0–4 (live; near-enterprise tech — GSC/store-sitemap/`next/image` still open) · AI Marketing Hub Phases 0–4
- [x] Monetization: boosts, featured, wallet spend on SKUs, fast-track, Growth Pack, AI credits, store slots, featured storefront, priority message, early cashback unlock, buyer statement, SKU coupons
- [x] Admin display-ad campaigns (homepage + browse sidebar + search inline)
- [x] Haram enforcement Phases A–D + F (vision E deferred) — see [haram-enforcement-roadmap.md](./haram-enforcement-roadmap.md)
- [x] Commerce trust copy on the public site (free to list, optional card checkout, not an escrow service)
- [x] GDPR export and self-serve deactivation · Brevo email (SendGrid and SES adapters)

Push notifications are still a stub. Email delivery, Stripe live mode, and solicitor sign-off are ops gates, not missing product code.

> **Note:** `apps/admin` is **deprecated** — do not treat it as a delivery target.

## Near-term (closed pilot → public Ireland)

| Area | Focus |
|------|--------|
| Ops | Confirm Stripe **live** keys and webhooks, Brevo (or SendGrid) delivery, R2 uploads, `RBAC_SEED_ENABLED=false`, and one €1–€5 card purchase. Checklist: [path-a-bep-checklist.md](../runbooks/path-a-bep-checklist.md). |
| Legal | Solicitor sign-off of Terms and Privacy before open registration. Drafts are already published. |
| GTM | Dublin concierge: verify → Connect → first card sale → ops cash BEP ([pilot-concierge-gtm.md](../runbooks/pilot-concierge-gtm.md)) |
| SEO | Finish measurement (GSC/Bing/GA4), add stores to sitemap, then split sitemap + listing `next/image` ([seo-audit Part 12](./seo-audit.md#part-12--november-2026-re-audit-snapshot)) |
| Monetization | No new SKUs until the first card fees exist. Buyer protection stays behind a legal gate. |
| AI Hub | Video / forecast only after pilot demand |
| Ads | Self-serve brand portal remains **Enterprise** (admin campaigns already live) |
| Account UX | Keep consolidating on `/account/*` |
| Public launch | December 2026 is the target window only after Path A exit plus the Path B gates (observability, load, accessibility) |

## Later (Enterprise+)

| Area | Deliverables |
|------|-------------|
| Multi-tenancy | Community / neighborhood scopes |
| Analytics | Deeper seller insights, platform metrics polish |
| Compliance | GDPR tooling, data export automation |
| Integrations | Public webhooks / partner SDK |
| Advertising | Advertiser self-serve into display slots |
| Vehicles | Irish reg lookup autofill (Cartell first, then MotorCheck) — editable prefill only; deferred until listing friction proves need ([pilot-deferred.md](../runbooks/pilot-deferred.md)) |

## Milestone overview

```mermaid
gantt
    title SellNearby roadmap (actual vs planned)
    dateFormat YYYY-MM
    section Shipped
    Foundation + MVP + transactions   :done, 2026-06, 2026-07
    Growth monetization 1-3 + AI hub  :done, 2026-07, 2026-07
    SEO + display ads MVP             :done, 2026-07, 2026-07
    section Next
    Live host on OVH                  :done, 2026-09, 2026-11
    Path A exit + public Ireland gate :2026-11, 2027-03
    Monetization 4-6+ (demand)        :2027-01, 2027-06
    section Later
    Enterprise self-serve ads         :2027-01, 2027-06
```

## Decision log

| Date | Decision | Rationale |
|------|----------|-----------|
| 2026-06 | pnpm monorepo | Workspace sharing, fast installs |
| 2026-06 | NestJS modular API | Clean architecture per domain |
| 2026-06 | Meilisearch | Fast full-text search, simple ops |
| 2026-06 | Stripe Connect | Marketplace payment splits |
| 2026-06 | Prisma ORM | Type-safe DB access (live in `apps/api`) |
| 2026-06-29 | Account vs storefront model | See [storefront-model.md](./storefront-model.md) |
| 2026-07 | Admin UI in `apps/web` | Single frontend; `apps/admin` retired |
| 2026-07 | Unified `/account` hub | MEMBER default role; buyer/seller namespaces legacy |
| 2026-07-22 | Roadmap rewritten to match shipped code | Prior placeholder timeline was obsolete |
| 2026-07-23 | Monetization status corrected | Buyer/seller SKUs beyond Phase 3 marked live where coded |
| 2026-07-23 | Revenue sanity + competitive GTM in blueprint | Operating €95–120k vs stretch ~€165–175k; multi-home wedge vs DoneDeal/FB |
| 2026-07-23 | §12 Year-1 execution plan added | Operating-first GMV phases, Month-6 gate, 14-day checklist |
| 2026-07-23 | Marketing & CAC budget in blueprint | Organic €35–80k vs paid €120–250k; contribution after marketing |
| 2026-07-24 | Bootstrap default locked | Solo + €30–50/mo; Year-1 €3–15k revenue; €95k ~24–36 mo |
| 2026-07-24 | §12.13 BEP + reinvest | Ops cash BEP ~3–8 mo; pocket €0 after stable BEP; reinvest surplus |
| 2026-07-24 | §12.14 first onboarding | Sellers-first concierge + listing URLs; free channels |
| 2026-09-20 | Production host | `sellnearby.ie` on OVH Compose; K8s is not the pilot path |
| 2026-11-24 | Commerce trust + BEP mechanics | Public copy matches fees; Buy now waits for Connect; first card sale is 0%; Mum & Baby and Freebies replace Perfumes and Supplements |
| 2026-11-25 | Docs synced to shipped code | Feature catalog, launch checklist, and this roadmap describe the November surface |
| 2026-11-29 | SEO maturity re-audit | Live prod smoke confirms Phases 0–4; trackers updated — near-enterprise tech, not full enterprise; open GSC/store sitemap/image LCP/off-page |
