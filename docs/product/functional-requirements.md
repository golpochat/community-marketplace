# Functional requirements

> **As of:** 2026-11-25  
> **Catalog of shipped behavior:** [features/README.md](../features/README.md)  
> **Pilot vs public gates:** [launch-checklist.md](./launch-checklist.md)  
> **Domain contracts:** `@community-marketplace/types` and [master-blueprint-v1.md](./master-blueprint-v1.md)

This list is the current requirement set. It is not a backlog. Items marked **Live** exist in code. Items marked **Open** are still required before a public Ireland launch or are explicitly deferred.

## FR-1: User management

| ID | Requirement | Status |
|----|-------------|--------|
| FR-1.1 | Phone OTP registration, then email activation. Password login for provisioned operator accounts. | Live |
| FR-1.2 | OTP login for existing members | Live |
| FR-1.3 | Email activation before the account exists | Live (delivery needs prod email keys) |
| FR-1.4 | Profile: name, avatar, bio, location | Live |
| FR-1.5 | Identity verification documents and admin review | Live |
| FR-1.6 | Admins can suspend, activate, and ban accounts | Live |
| FR-1.7 | Self-serve account deactivation and personal data export | Live |

## FR-2: Listings

| ID | Requirement | Status |
|----|-------------|--------|
| FR-2.1 | Create, edit, pause, and end listings. Delete only drafts and rejected listings. | Live |
| FR-2.2 | Browse by homepage and category | Live |
| FR-2.3 | Categories, images, condition, price, location. Pilot set includes Mum & Baby and Freebies. | Live |
| FR-2.4 | Lifecycle includes draft, pending review, active, reserved, paused, sold, ended, and moderation states | Live |
| FR-2.5 | Admins approve or reject listings | Live |
| FR-2.6 | Public storefront per seller, with a free live-listing shelf and paid Keep Live | Live |
| FR-2.7 | Free reserve for an ID-verified member after seller approval (4 / 12 / 24 hours) | Live |
| FR-2.8 | Full blueprint category tree | Open |

## FR-3: Messaging

| ID | Requirement | Status |
|----|-------------|--------|
| FR-3.1 | Buyer can message a seller about a listing | Live |
| FR-3.2 | Real-time delivery over WebSocket | Live |
| FR-3.3 | Conversation history and read state | Live |
| FR-3.4 | In-app notification for new messages | Live |
| FR-3.5 | Paid priority message (€0.49, 24 hours, buyer-only) | Live |
| FR-3.6 | Mobile/web push via FCM | Open (stub) |

## FR-4: Payments

| ID | Requirement | Status |
|----|-------------|--------|
| FR-4.1 | Card checkout on Stripe. Listing price is what the buyer pays. | Live |
| FR-4.2 | Seller Stripe Connect onboarding. Buy now stays unavailable until charges and onboarding are complete. | Live |
| FR-4.3 | Buyer purchases, seller earnings, receipts | Live |
| FR-4.4 | Seller service fee: 10% default, 8% verified, 0% on the first successful card sale. No fee on cash or collection. | Live |
| FR-4.5 | Cashback into SellNearby Credit on eligible card payments | Live |
| FR-4.6 | Disputes, separate from card refunds. Staff refund is a second action. | Live |
| FR-4.7 | Wallet credit applied to a listing card payment | Open |
| FR-4.8 | Buyer protection add-on | Open (legal gate) |

## FR-5: Search

| ID | Requirement | Status |
|----|-------------|--------|
| FR-5.1 | Full-text search | Live |
| FR-5.2 | Ranking respects boosts and featured slots | Live |
| FR-5.3 | Listings index on create and update. Admins can rebuild the index. | Live |

## FR-6: Moderation

| ID | Requirement | Status |
|----|-------------|--------|
| FR-6.1 | Reports on listings, users, and messages | Live |
| FR-6.2 | Admin queue to resolve or dismiss | Live |
| FR-6.3 | Temporary and permanent bans | Live |
| FR-6.4 | Hard/soft keyword filters, category review flags, image filename heuristics, public prohibited-items page | Live |
| FR-6.5 | Vision classification of uploaded images | Open |

## FR-7: Administration

| ID | Requirement | Status |
|----|-------------|--------|
| FR-7.1 | Operator dashboards, including a 7-day card vs cash/off-platform close mix | Live |
| FR-7.2 | User, listing, verification, dispute, fraud, and monetization management | Live |
| FR-7.3 | Audit log of admin actions | Live |
| FR-7.4 | RBAC with per-user grant and deny | Live |

## FR-8: Growth products

| ID | Requirement | Status |
|----|-------------|--------|
| FR-8.1 | Boosts, featured listings, featured storefront, fast-track, store slots, Keep Live, Growth Pack, AI credit packs | Live |
| FR-8.2 | SKU coupons that never touch the seller service fee | Live |
| FR-8.3 | Admin display-ad campaigns (offline payment) | Live, settings-gated |
| FR-8.4 | AI Marketing Hub copy and image tools | Live, settings-gated |
| FR-8.5 | Advertiser self-serve ads, seller bundles, urgent badge | Open |
