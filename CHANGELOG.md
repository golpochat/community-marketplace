# Changelog

All notable changes to Community Marketplace are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

Current product surface: [docs/features/README.md](docs/features/README.md).  
Launch gates: [docs/product/launch-checklist.md](docs/product/launch-checklist.md).

## [Unreleased]

Documented against `main` as of 2026-11-25. No version tag since 0.1.0. Production runs from Docker Compose on OVH (`sellnearby.ie`), updated with `infra/scripts/vps-update.sh`.

### Added

- Unified web app: public marketplace, `/account`, `/admin`, and `/super-admin` in `apps/web` (`apps/admin` deprecated)
- Phone OTP registration, email activation, JWT sessions, OTP login
- Listings, ten-category pilot browse (including Mum & Baby and Freebies), Meilisearch, storefronts, shop shelf, and Keep Live
- Listing reserve for ID-verified members (seller-approved, 4 / 12 / 24 hours)
- Stripe Connect, card checkout, receipts, cashback into SellNearby Credit, and seller earnings
- Seller service fee: 10% default, 8% verified, 0% on the first successful card sale. No fee on cash or collection.
- Buy now hidden until the seller can accept charges (Card pay unavailable)
- Sale-close prompt (card, cash, off-platform, other) and a 7-day close mix on the admin dashboard
- Disputes plus a separate staff refund path, with a 48-hour card review playbook
- Boosts, featured listings, featured storefront, fast-track verification, store slots, Growth Pack, AI credit packs, priority message, early cashback unlock, buyer statement, and SKU coupons
- AI Marketing Hub (copy and image tools, credit meter). Video and forecast deferred. Publish switch defaults off.
- Admin display-ad campaigns (homepage, browse sidebar, search inline). Advertiser self-serve not built.
- Haram enforcement phases A–D and F (keywords, category flags, filename heuristics, public prohibited-items page). Vision deferred.
- Seller verification, fraud limits, reports, bans, message moderation, and audit log
- GDPR self-serve deactivation and data export. Cookie banner when analytics is configured.
- SEO phases 0–4 in the web app (metadata, sitemap, landing pages, JSON-LD, guides)
- Transactional email with Brevo as the default provider, plus SendGrid and SES adapters
- Health probes, Prometheus metrics, Pino logs, BullMQ workers, R2 uploads
- Pilot runbooks: OVH deploy, Path A to ops cash break-even, concierge GTM, dispute and refund playbook

### Changed

- Card checkout charges selected delivery with the item; platform fee stays on the item only; receipts show Item / Delivery / Total
- Admin refund approve accepts `refund_payment` or `manage_payments`
- Public commerce copy: free to list, optional card checkout, no escrow, cash collection at members’ own risk
- Checkout and upload errors use member-facing text instead of internal API hints

### Not in this release

- Vision image moderation, full blueprint category tree, wallet credit on listing checkout
- Buyer protection add-on, seller subscription bundles, urgent badge, advertiser self-serve
- Production push notifications, Sentry, public status page, solicitor-signed legal pack

## [0.1.0] - 2026-06-24

### Added

- Initial monorepo scaffold (api, web, admin, packages)
- Auth: OTP, JWT, email activation
- RBAC with roles and permissions
- Listings, chat, payments, notifications, search modules
- Prisma schema and migrations
- Docker Compose development stack

[Unreleased]: https://github.com/golpochat/community-marketplace/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/golpochat/community-marketplace/releases/tag/v0.1.0
