# Monetization

> **This document has been consolidated.**

The single canonical planning document is:

**[master-blueprint-v1.md](./master-blueprint-v1.md)** — SellNearby Master Blueprint (v1)

It includes monetization, pricing, rollout, revenue model, competitive positioning / Year-1 GTM (§11), UX flows, safety, moderation, and category tree — with full engineering specs, copy, and policy in appendices A–L.

**Revenue stance:** [§4](./master-blueprint-v1.md#4-revenue-projection-12-months) — bootstrap: Year-1 **€3k–€15k**, marketing **€30–€50/mo**, solo; **ops cash BEP ~3–8 months** then reinvest ([§12.13](./master-blueprint-v1.md#1213-break-even--reinvest-rules)). **Execute:** [§12](./master-blueprint-v1.md#12-year-1-execution-plan).

**Implementation status (2026-11-25):** Foundation through Growth Phases 1 / 1.5 / 2 / 3 are live, plus wallet spend on platform SKUs (not on listing checkout), buyer statements, **priority message**, store slots, featured storefront, Keep Live, AI credit packs, Seller Growth Pack, and SKU coupons. Card listing checkout stays card-only. Seller service fee is 10% (8% verified), with **0% on the first successful card sale** and no fee on cash or collection. Buy now stays unavailable until Stripe Connect can take charges. Featured listing slots remain card-only. Still open: buyer protection (legal), Starter/Pro/Premium packages, advertiser self-serve ads, GMV wallet+card mix — see [§1.2 Revenue streams](./master-blueprint-v1.md#12-revenue-streams) and [Growth phases](./master-blueprint-v1.md#growth-phases). Catalog: [features/README.md](../features/README.md).

### SKU coupons (exclude commission)

Admin → Monetization → **Coupons** creates redeemable codes (percent or fixed EUR) for **platform-purchase SKUs only** (boosts, featured, AI packs, growth pack, store slots, fast-track, priority message, early unlock, buyer statement). Sellers/buyers enter the code at SKU checkout.

**Never** applies to card listing checkout / seller service fee (commission). First successful card sale fee waiver and admin fee overrides stay separate. A coupon on a boost skips first-boost / Growth Pack auto-discounts for that purchase (no stacking).

### External display advertising (brands / sponsors)

**Admin campaign MVP (Phases 1–2):** ops upload a creative and schedule it into existing slots — homepage leaderboard, browse/category sidebar, and search/browse inline are live. Payment stays offline. Gated by `ADS_SYSTEM_ENABLED` + `displayAdsEnabled` (optional `ADS_PREVIEW_MODE` for empty shells). See [display-ads-admin-campaigns.md](./display-ads-admin-campaigns.md).

**Not built:** advertiser self-serve portal, in-product checkout, CPM auctions.

Sellers already buy **boosts** and **featured** via Listing promotions — separate from brand banner slots.

**Planned later (roadmap Enterprise):**
- Advertiser (or admin-on-behalf) self-serve: creative, targeting, schedule, checkout
- Advanced reporting beyond basic impression/click counters

For payment implementation details (seller products), see [payments API](../api/payments.md).

### Money vocabulary (glossary)

| Term | Meaning | User-facing? |
|------|---------|--------------|
| **SellNearby Credit** | Soft EUR balance (cashback + top-up packs). Spend on platform SKUs; no cash-out. | Yes — primary brand |
| **BuyerWallet** / route `/account/wallet` | Code/DB row and URL for that Credit balance | Code/URL only |
| **WalletTransaction** | Movement of SellNearby Credit (earn, spend, expire, top-up) | Prefer “Credit activity” in UI |
| **CashbackGrant** | Pending cashback before cooling unlock | Prefer “Pending cashback” |
| **LedgerEntry** | Payment settlement audit (charge / refund / payout) — not the buyer Credit wallet | Admin/ops |
| **Settlement / payout** | Stripe Connect money to the seller’s bank | Never call this “Credit” |
| **Escrow** | Not offered today | Disclaimer only |
| **AI free units** | Monthly free Marketing Hub generation quota | Keep distinct from Credit |
| **AI credit pack** | Paid SKU that **adds SellNearby Credit** | CTA: “Top up SellNearby Credit” |
