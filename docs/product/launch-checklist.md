# Launch Readiness Checklist

> **As of:** 2026-11-29 · **App version:** 0.1.0 (pre-1.0)  
> **Live host:** `https://sellnearby.ie` and `https://api.sellnearby.ie` (Docker Compose on OVH). Update with `./infra/scripts/vps-update.sh`. Kubernetes is optional, not this host.  
> **Host check (2026-11-29):** web `200`, `GET /api/health/ready` and `/api/health/live` OK (Postgres, Redis, Meilisearch up).  
> **Feature catalog:** [features/README.md](../features/README.md) · **Path A pipes:** [path-a-bep-checklist.md](../runbooks/path-a-bep-checklist.md)  
> **Related:** [functional-requirements.md](./functional-requirements.md) · [non-functional-requirements.md](./non-functional-requirements.md) · [capacity-and-scale-research.md](./capacity-and-scale-research.md) · [master-blueprint-v1.md](./master-blueprint-v1.md) · [ovh-vps-deploy.md](../runbooks/ovh-vps-deploy.md)

Single canonical checklist for **closed pilot** vs **public Ireland launch**. Tick items as you complete them.

> **Ready to start?** Follow the step-by-step runbook: [pilot-kickoff.md](../runbooks/pilot-kickoff.md) · Smoke test: `.\scripts\smoke-pilot.ps1 -BaseUrl "https://api.sellnearby.ie"`

---

## How to read this document

### Status symbols (implementation)

| Symbol | Meaning |
|--------|---------|
| ✅ | Done in codebase (may still need prod config) |
| ⚠️ | Partial, stub, or pilot-only with manual workaround |
| ❌ | Missing or blocker for that launch tier |
| 📋 | Planned (blueprint / roadmap — not required for first launch) |

### Launch tiers

| Column | Meaning |
|--------|---------|
| **Pilot** | Closed beta — invite-only, real money OK, manual ops acceptable |
| **Public** | Open Ireland launch — legal, safety, and ops must be solid |

### Executive verdict

| Launch type | Ready? | What's missing |
|-------------|---------|----------------|
| **Local / demo** | ✅ Yes | — |
| **Closed pilot on the live VPS** | ⚠️ Code is in `main`. Host is up (health checked 2026-11-29). | Confirm Stripe **live** keys and webhooks, Brevo (or SendGrid) delivery, R2 listing photo (no 403), `RBAC_SEED_ENABLED=false` + secrets rotated, and one €1–€5 card purchase (expect **0%** fee on that seller’s first card sale). Solicitor sign-off can wait for invite-only if the published drafts are accepted for known sellers. |
| **Public Ireland** (open registration) | ❌ Not yet | Signed legal pack, Sentry and alerting, status page, load test, accessibility pass. December 2026 is the target window, not a finished launch. |

---

## 1. Functional requirements (FR)

### FR-1 — User management

| ID | Feature | Sub-features | Pilot | Public | Status |
|----|---------|--------------|-------|--------|--------|
| FR-1.1 | Registration | Phone OTP, then name and email. Password is for provisioned operators. | Must | Must | ✅ |
| FR-1.2 | Login | Password + OTP | Must | Must | ✅ |
| FR-1.3 | Email activation | Activation link, resend | Should | Must | ⚠️ Code ✅; needs **Brevo** (default) or SendGrid **and domain auth** in prod |
| FR-1.4 | Profile | Name, avatar, bio, location, phone | Must | Must | ✅ (+ R2 uploads) |
| FR-1.5 | Identity verification | ID docs, selfie, admin review | Should | Must | ✅ Seller verification flow |
| FR-1.6 | Account status | Suspend / activate / ban | Must | Must | ✅ Admin + moderation |
| — | Account deletion | GDPR right to erasure | Nice | Must | ✅ Self-serve deactivate + anonymize |
| — | Data export | GDPR portability | Nice | Must | ✅ `GET /users/me/data-export` |
| — | Cookie consent | EU cookie banner | Nice | Must | ⚠️ Banner when GA/Plausible env is set; `/cookies` published |

**Pilot checklist**

- [ ] Registration + login smoke-tested on prod
- [ ] Brevo (or the selected email provider) configured; activation emails deliver
- [ ] Seller verification flow tested end-to-end

**Public checklist**

- [ ] Email activation enforced before sensitive actions
- [x] Account deletion + data export implemented
- [x] Cookie consent banner + policy published (analytics gated on env)

---

### FR-2 — Listings

| ID | Feature | Sub-features | Pilot | Public | Status |
|----|---------|--------------|-------|--------|--------|
| FR-2.1 | Listing CRUD | Create, edit; delete drafts/rejected only; pause/end after publish | Must | Must | ✅ |
| FR-2.2 | Browse | Homepage, category, pagination | Must | Must | ✅ |
| FR-2.3 | Listing metadata | Categories, images, condition, price, location | Must | Must | ✅ |
| FR-2.4 | Lifecycle | Draft → active → sold → expired → renew | Must | Must | ✅ (+ expiry jobs) |
| FR-2.5 | Admin listing review | Approve / reject / moderation queue | Should | Must | ✅ |
| — | Image upload | Presigned R2 URLs | Must | Must | ✅ (needs **R2 prod bucket**) |
| — | Featured / boosted | Paid visibility | Nice | Should | ✅ Monetization live |
| — | Share links | Short URLs, share analytics | Nice | Nice | ✅ |
| — | Seller storefront | Public `/store/[slug]` | Should | Must | ✅ |
| — | Shop shelf | 5 free live listings on primary store, 3 on an extra store | Should | Must | ✅ |
| — | Keep Live | Paid stay-live above free shelf (7d €1.99 / 30d €4.99) | Nice | Should | ✅ |
| — | Listing reserve | Free hold after seller approval (4 / 12 / 24h) | Nice | Should | ✅ |
| — | Favorites / saved | Buyer saved listings | Nice | Should | ✅ |
| — | Reviews | Buyer ↔ seller reviews | Nice | Should | ✅ |
| — | Pilot categories | Ten categories, including Mum & Baby and Freebies | Must | Must | ✅ Perfumes and Supplements removed from the seed |
| — | Full category tree | Blueprint v1 hierarchy | Nice | Must | ❌ Not migrated |
| — | Prohibited category flags | `requiresReview` / `isHidden` | Nice | Must | ✅ Phase C. Apply rollout on prod if not already. |
| — | Keyword filter (hard/soft) | Auto-flag on create | Nice | Must | ✅ Phases A–B when `keywordFilters.enabled` |
| — | Image filename heuristics | Block banned filenames | Nice | Should | ✅ Phase D. Vision classification is still deferred. |
| — | Urgent badge / auto-refresh | Paid add-ons | 📋 | 📋 | ❌ Priced, not built |

**Pilot checklist**

- [ ] R2 prod bucket + public URL configured
- [ ] Create listing with images works on prod
- [ ] Listing expiry / renew job verified

**Public checklist**

- [ ] Full category tree migrated from blueprint
- [x] Keyword filters + prohibited category enforcement in code (vision still deferred)
- [x] Public prohibited-items policy linked at listing create

---

### FR-3 — Messaging

| ID | Feature | Sub-features | Pilot | Public | Status |
|----|---------|--------------|-------|--------|--------|
| FR-3.1 | Listing chat | Open thread from listing | Must | Must | ✅ |
| FR-3.2 | Real-time delivery | WebSocket gateway | Should | Must | ✅ |
| FR-3.3 | History | Paginated messages, read state | Must | Must | ✅ |
| FR-3.4 | Push for messages | FCM mobile/web push | Nice | Should | ⚠️ FCM stubbed; in-app ✅ |
| — | Message moderation | Admin message review | Should | Must | ✅ |
| — | Priority messaging SKU | Paid inbox pin, €0.49 / 24h, buyer-only | Nice | Should | ✅ |

**Pilot checklist**

- [ ] Chat open from listing detail on prod
- [ ] WebSocket reconnect tested on mobile browser

**Public checklist**

- [ ] FCM push notifications production-ready (or documented as in-app only)

---

### FR-4 — Payments

| ID | Feature | Sub-features | Pilot | Public | Status |
|----|---------|--------------|-------|--------|--------|
| FR-4.1 | Card checkout | Stripe PaymentIntent, buyer UI | Must | Must | ✅ (needs **Stripe live**) |
| FR-4.2 | Seller Connect | Express onboarding, payout eligibility | Must | Must | ✅ |
| FR-4.3 | Payment history | Buyer purchases, seller earnings | Must | Must | ✅ |
| FR-4.4 | Payment notifications | In-app + email on success/fail | Should | Must | ⚠️ In-app ✅; email needs Brevo or SendGrid in prod |
| — | Webhooks | `payment_intent.succeeded`, refunds, disputes | Must | Must | ✅ |
| — | Platform fee | 10% default, 8% verified, **0% first successful card sale** | Must | Must | ✅ Cash and collection stay at 0% |
| — | Buy now gate | Disabled until Connect charges and onboarding are complete | Must | Must | ✅ Copy: “Card pay unavailable” |
| — | Fraud limits | Daily payment cap, self-purchase block | Must | Must | ✅ |
| — | Refunds | Admin / dispute-driven | Should | Must | ⚠️ Admin approve path live. Resolving a dispute does not refund by itself. [Ops playbook](../runbooks/dispute-refund-playbook.md) |
| — | Disputes module | Buyer/seller dispute CRUD | Should | Must | ✅ UI + API |
| — | Sale close | Card vs cash vs off-platform when marking sold | Should | Should | ✅ 7-day mix on the admin dashboard |
| — | Buyer protection SKU | Optional checkout add-on | 📋 | 📋 | ❌ Phase 5 (legal gate) |
| — | Wallet spend at checkout | Credits + card split on listing GMV | 📋 | 📋 | ❌ Listing checkout is card-only. Credits already pay platform SKUs. |
| — | Apple Pay / Google Pay | Express checkout | 📋 | Nice | ❌ Phase 7+ |
| — | Bank transfer | Off-card payments | 📋 | 📋 | ❌ Explicitly out of v1 |

**Pilot checklist**

- [ ] Stripe **live** mode enabled
- [ ] Connect onboarding completes for test seller on prod
- [ ] End-to-end purchase + webhook + seller payout path verified
- [ ] Stripe webhook endpoint registered on prod URL
- [x] Internal refund / dispute playbook written ([runbook](../runbooks/dispute-refund-playbook.md))

**Public checklist**

- [ ] Public refund & dispute policy published
- [ ] Payment failure / refund emails deliver via the configured provider

---

### FR-5 — Search

| ID | Feature | Sub-features | Pilot | Public | Status |
|----|---------|--------------|-------|--------|--------|
| FR-5.1 | Full-text search | Meilisearch index | Must | Must | ✅ |
| FR-5.2 | Relevance ranking | Boosted/featured sort | Should | Must | ✅ |
| FR-5.3 | Auto-index | On listing create/update | Must | Must | ✅ |
| — | Faceted filters | Price, category, condition | Nice | Should | ⚠️ Basic; geo/facets 📋 roadmap |
| — | Autocomplete | Search suggestions | Nice | Should | ⚠️ Partial |
| — | Admin reindex | Full rebuild tool | Should | Must | ✅ |

**Pilot checklist**

- [ ] Meilisearch prod instance secured (master key)
- [ ] New listing appears in search within expected latency

---

### FR-6 — Moderation & trust

| ID | Feature | Sub-features | Pilot | Public | Status |
|----|---------|--------------|-------|--------|--------|
| FR-6.1 | User reports | Report listing / user / message | Must | Must | ✅ |
| FR-6.2 | Report queue | Admin resolve / dismiss | Must | Must | ✅ |
| FR-6.3 | Bans | Temp / permanent, appeals | Must | Must | ✅ |
| — | Listing moderation | Pending review, hard reject | Should | Must | ✅ |
| — | Fraud dashboard | Admin fraud tools | Should | Must | ✅ |
| — | Violation score | Points + thresholds | Nice | Should | ❌ Blueprint only |
| — | Image vision flags | Auto-detect prohibited images | Nice | Should | ❌ Phase E deferred. Filename heuristics are live (Phase D). |
| — | Escalation queue | Separate assignee filter | Nice | Should | ⚠️ Partial |
| — | Public prohibited-items page | `/policies/prohibited-items` | Nice | Must | ✅ Linked from listing create |
| — | Haram catalog enforcement | Category + keyword + admin | Nice | Must | ✅ Phases A–D + F in code. Prod reindex smoke still open. |

**Pilot checklist**

- [ ] Report → admin queue → action tested once
- [ ] Moderation staffing assigned (who watches queue daily)

**Public checklist**

- [x] Prohibited items policy page live
- [x] Keyword / category enforcement implemented (vision still deferred)
- [ ] Appeal process documented in community rules

---

### FR-7 — Administration

| ID | Feature | Sub-features | Pilot | Public | Status |
|----|---------|--------------|-------|--------|--------|
| FR-7.1 | Dashboard | Users, listings, reports, revenue stats | Must | Must | ✅ |
| FR-7.2 | User & listing mgmt | Search, edit, suspend | Must | Must | ✅ |
| FR-7.3 | Audit log | Timestamped admin actions | Should | Must | ✅ |
| — | RBAC | Roles, permissions, super-admin | Must | Must | ✅ |
| — | Seller verification queue | Approve / reject / force reverify | Must | Must | ✅ |
| — | Fast-track priority | Paid queue bump | Nice | Should | ✅ |
| — | Monetization hub | Fees, cashback, SKU pricing, ledger | Must | Must | ✅ |
| — | Price / delivery reviews | Admin review workflows | Nice | Should | ✅ |
| — | Notifications broadcast | Admin → user notifications | Should | Must | ✅ |

**Pilot checklist**

- [ ] `RBAC_SEED_ENABLED=false` in production
- [ ] Admin accounts use strong passwords + MFA on GitHub/email
- [ ] Super-admin access limited to founders

---

### FR-8 — Monetization (blueprint)

| Feature | Sub-features | Pilot | Public | Status |
|---------|--------------|-------|--------|--------|
| Platform fee + cashback | 10% / 8% verified / 0% first successful card sale, 1.5% cashback wallet | Must | Must | ✅ |
| Listing boosts | 7d/30d, Stripe, badge, ranking | Nice | Should | ✅ |
| Featured slots | Homepage/category, caps, expiry | Nice | Should | ✅ |
| Fast-track verification | €2.99, priority queue | Nice | Should | ✅ |
| Wallet spend | Credits → boosts / fast-track / early unlock | Nice | Should | ✅ |
| Display ad campaigns | Admin creatives → homepage / browse / search slots | Nice | Nice | ✅ (env + publish gated) |
| AI Marketing Hub | Credits, text/image tools, Growth Pack, featured store | Nice | Nice | ✅ (publish gated) |
| Priority message | €0.49 / 24h, buyer-only | Nice | Should | ✅ |
| SKU coupons | Percent or fixed on platform purchases only | Nice | Nice | ✅ Never on the seller service fee |
| Store slots / featured store | Extra storefronts + homepage strip | Nice | Nice | ✅ |
| Keep Live | Stay live above free shop-shelf cap | Nice | Should | ✅ |
| Listing reserve | Verified-buyer hold after seller approval | Nice | Should | ✅ |
| Buyer micro-SKUs | Alerts, wanted ads (beyond early unlock) | 📋 | 📋 | ❌ Phase 4 |
| Seller packages | Starter / Pro / Premium bundles | 📋 | 📋 | ❌ Phase 6 |

**Pilot checklist**

- [ ] Boost + featured Stripe live purchase tested once
- [ ] Cashback grant appears on buyer wallet after card purchase

---

### FR-9 — Notifications

| Feature | Sub-features | Pilot | Public | Status |
|---------|--------------|-------|--------|--------|
| In-app notifications | Bell, read/unread, types | Must | Must | ✅ |
| Email (transactional) | Activation, payment, verification | Must | Must | ⚠️ Brevo is the default provider. SendGrid and SES adapters exist. Prod key + domain auth still required. |
| Push (FCM) | Mobile / PWA push | Nice | Should | ❌ Stub |
| Seller verification nudge | Force-reverify notification | Must | Must | ✅ |

---

## 2. Non-functional requirements (NFR)

### Performance

| ID | Requirement | Target | Pilot | Public | Status |
|----|-------------|--------|-------|--------|--------|
| NFR-P1 | API p95 read | < 200 ms | Should | Must | ⚠️ Not load-tested |
| NFR-P2 | API p95 write | < 500 ms | Should | Must | ⚠️ Not load-tested |
| NFR-P3 | WebSocket latency | < 100 ms | Nice | Should | ⚠️ Not measured |
| NFR-P4 | Search p95 | < 150 ms | Should | Must | ⚠️ Not measured |
| NFR-P5 | Lighthouse score | ≥ 85 | Nice | Must | ⚠️ Not verified on prod |

- [ ] Baseline load test on staging (pilot)
- [ ] Lighthouse audit on prod homepage (public)

### Scalability

Staged envelopes and hard limits: [capacity-and-scale-research.md](./capacity-and-scale-research.md). Canonical NFR table: [non-functional-requirements.md](./non-functional-requirements.md).

| ID | Requirement | Target | Pilot | Public | Status |
|----|-------------|--------|-------|--------|--------|
| NFR-S1 | Concurrent users (CCU) | 10,000 (Public) | ≤150 (Must stay under) | Must | ⚠️ Pilot envelope estimate; Public unproven |
| NFR-S2 | Horizontal scaling | HPA 2–10 pods (Public) | Nice (Compose = 1 API) | Must | ✅ K8s HPA defined; not live pilot path |
| NFR-S3 | Listing catalog (active) | 1M+ (Public) | ≤15k comfortable | Must | ⚠️ Pilot estimate; Public untested |
| NFR-S4 | Search index | 1M+ docs (Public) | Sized to pilot catalog | Must | ⚠️ Meilisearch; untested at Public scale |

### Availability & reliability

| ID | Requirement | Target | Pilot | Public | Status |
|----|-------------|--------|-------|--------|--------|
| NFR-A1 | Uptime SLA | 99.9% | Nice | Must | ❌ No SLA / status page yet |
| NFR-A2 | RPO | < 1 hour | Must | Must | ⚠️ Backup scripts exist; schedule unverified |
| NFR-A3 | RTO | < 4 hours | Should | Must | ⚠️ Runbook exists; not drilled |
| NFR-A4 | Health checks | All services | Must | Must | ✅ `/health/live`, `/ready`, `/queues` |

- [ ] Scheduled Postgres backups configured
- [ ] Backup restore drill completed ([restore-backup runbook](../runbooks/restore-backup.md))
- [ ] Rollback drill completed ([rollback runbook](../runbooks/rollback.md))
- [ ] Public status page live (public launch)

### Security

| ID | Requirement | Target | Pilot | Public | Status |
|----|-------------|--------|-------|--------|--------|
| NFR-SEC1 | TLS everywhere | HTTPS only | Must | Must | ✅ Certs on `sellnearby.ie` and `api.sellnearby.ie` |
| NFR-SEC2 | JWT expiry | 15 min | Must | Must | ✅ |
| NFR-SEC3 | Password min length | 8 chars | Must | Must | ✅ |
| NFR-SEC4 | OTP rate limit | 5 sends / 10 min; 5 verify attempts / code | Must | Must | ✅ |
| NFR-SEC5 | Admin IP allowlist | Traefik middleware | Nice | Must | ⚠️ Config exists; enable in prod |
| NFR-SEC6 | Secrets management | Compose `.env.prod` on OVH (+ optional K8s External Secrets) | Must | Must | ⚠️ Live path is Compose env files; rotate from defaults and audit |
| NFR-SEC7 | OWASP Top 10 | Required | Should | Must | ⚠️ No formal pen test |
| — | Stripe webhook signature verify | Required | Must | Must | ✅ |
| — | RBAC seed disabled in prod | Required | Must | Must | ⚠️ Must be `false` on the VPS; confirm in `.env.prod` (still unchecked below) |
| — | CORS locked to prod domains | Required | Must | Must | ⚠️ Config via env |

- [ ] All prod secrets rotated from dev defaults
- [ ] `JWT_SECRET` strong and unique in prod
- [ ] CORS_ORIGIN set to prod web URL only
- [ ] Admin IP allowlist enabled (public launch)
- [ ] Dependency / CVE scan policy in place

### Maintainability

| ID | Requirement | Pilot | Public | Status |
|----|-------------|-------|--------|--------|
| NFR-M1 | pnpm monorepo | ✅ | ✅ | ✅ |
| NFR-M2 | TypeScript strict | ✅ | ✅ | ✅ |
| NFR-M3 | API docs | Should | Must | ⚠️ Markdown docs; OpenAPI partial |
| NFR-M4 | IaC | Must | Must | ✅ Docker + K8s overlays |

### Accessibility & UX

| ID | Requirement | Pilot | Public | Status |
|----|-------------|-------|--------|--------|
| NFR-U1 | WCAG AA | Nice | Must | ⚠️ Not audited |
| NFR-U2 | PWA installable | Nice | Should | ✅ next-pwa + manifest |
| NFR-U3 | Mobile responsive | Must | Must | ✅ |

### Observability

| ID | Requirement | Pilot | Public | Status |
|----|-------------|-------|--------|--------|
| NFR-O1 | Structured logging (Pino JSON) | Must | Must | ✅ |
| NFR-O2 | Distributed tracing (OTEL) | Nice | Should | ⚠️ Optional env; not fully wired |
| NFR-O3 | Error tracking (Sentry) | Should | Must | ❌ Not integrated |
| NFR-O4 | Metrics (Prometheus + Grafana) | Should | Must | ⚠️ `/api/metrics` ✅; dashboards TBD |

- [ ] Sentry (or equivalent) connected to prod API + web
- [ ] Grafana dashboards for error rate, latency, queue depth
- [ ] Alert rules configured (error spike, queue backlog, disk)

---

## 3. Automation & background jobs

| Area | What | Pilot | Public | Status |
|------|------|-------|--------|--------|
| **CI** | Lint, typecheck, build, Docker image | Must | Must | ✅ `build.yml` |
| **CD (live path)** | Compose update on OVH | Must | Must | ✅ `./infra/scripts/vps-update.sh` |
| **CD (optional K8s)** | Workflows for develop / main / prod | Nice | Nice | ✅ `deploy-*.yml` — not the sellnearby.ie host |
| **DB migrations** | `prisma migrate deploy` in pipeline / VPS update | Must | Must | ✅ |
| **Listing expiry** | Cron / BullMQ job | Must | Must | ✅ |
| **Reserve expiry** | End hold when timer elapses | Must | Must | ✅ |
| **Boost expiry** | Remove ranking bump | Must | Must | ✅ |
| **Featured expiry** | Remove from featured feeds | Must | Must | ✅ |
| **Cashback unlock** | Scheduled grant unlock | Must | Must | ✅ |
| **Search reindex** | On listing change + admin full reindex | Must | Must | ✅ |
| **Email sending** | Brevo by default; SendGrid / SES adapters | Must | Must | ⚠️ Needs prod API key |
| **Stripe webhooks** | Payment + platform purchase fulfillment | Must | Must | ✅ |
| **DB backups** | Scheduled Postgres (+ R2 optional) | Must | Must | ⚠️ Scripts exist; cron TBD on the VPS |
| **Automated tests in CI** | API coverage + web Vitest + Playwright Chromium smoke | Should | Must | ✅ `build.yml` `test` + browser smoke after web build |
| **Smoke tests post-deploy** | Login, checkout, health | Should | Must | ⚠️ Health verified 2026-11-29; full matrix still manual ([pilot-testing](../runbooks/pilot-testing.md)) |
| **Alerting** | Error rate, queue depth, disk | Should | Must | ❌ Grafana alerts TBD |
| **Dependabot / security scan** | CVE monitoring | Nice | Must | ⚠️ Trivy in CI ✅; Dependabot settings still verify |

- [ ] GitHub Actions secrets complete for any K8s workflow you still use
- [x] Public health smoke on prod (`/api/health/ready` + `/api/health/live`, 2026-11-29)
- [ ] Full Section 7 smoke matrix on prod (auth, listing image, card purchase)
- [ ] Backup cron scheduled on prod Postgres
- [x] CI test job present (`build.yml`: API coverage, web tests, Playwright auth smoke, Trivy)

---

## 4. Tools & third-party services

| Tool | Purpose | Pilot | Public | Setup checklist |
|------|---------|-------|--------|-----------------|
| **Stripe** | Connect + card payments + webhooks | Must | Must | See below |
| **Brevo** (default) | Transactional email | Must | Must | API key, domain auth (SPF / DKIM), activation mail reaches inbox |
| **SendGrid** | Optional email adapter | Nice | Nice | Only if `emailProvider` is switched off Brevo |
| **Cloudflare R2** | Listing + avatar media | Must | Must | See below |
| **PostgreSQL** | Primary DB | Must | Must | See below |
| **Redis** | Cache + BullMQ | Must | Must | See below |
| **Meilisearch** | Search index | Must | Must | See below |
| **Kubernetes / Docker** | Runtime | Must | Must | Live path is Docker Compose on OVH. K8s overlays are unused for this host. |
| **Traefik / ingress** | TLS + routing | Must | Must | See below |
| **GitHub Actions** | CI/CD | Must | Must | See below |
| **Domain + DNS** | Production domains | Must | Must | See below |
| **FCM / Firebase** | Push notifications | Nice | Should | ❌ Not production-ready |
| **Sentry** | Error tracking | Should | Must | ❌ Not set up |
| **Grafana + Prometheus** | Metrics & alerts | Should | Must | ⚠️ Partial |
| **OpenAI** (optional) | AI Marketing Hub text, Anthropic fallback | Nice | Nice | Hub stays off until `aiMarketingEnabled` |
| **Stripe CLI** | Dev webhook testing | Dev only | — | ✅ For local QA |

### Stripe

- [ ] Live mode enabled
- [ ] Connect platform profile complete
- [ ] Webhook endpoint on prod API URL
- [ ] Webhook signing secret in prod env
- [ ] Payout schedule and business verification complete
- [ ] Test purchase on live mode (small amount)

### Email (Brevo default)

- [ ] API key in prod secrets (Brevo, or SendGrid if that provider is selected)
- [ ] Domain authentication (SPF / DKIM)
- [ ] From address verified
- [ ] Activation email delivers to inbox (not spam)

### Cloudflare R2

- [ ] Production bucket created
- [ ] `R2_PUBLIC_URL` configured
- [ ] CORS allows prod web origin
- [ ] Upload + display tested on prod

### Data & search

- [ ] Managed Postgres with automated backups
- [ ] Redis with no eviction of BullMQ keys
- [ ] Meilisearch master key secured; not exposed publicly

### Infrastructure

- [ ] Staging deploy verified end-to-end
- [x] Production host updated via `./infra/scripts/vps-update.sh` (Compose on OVH)
- [ ] Optional Kubernetes production workflow, if you ever leave the VPS
- [x] TLS certificates valid for `sellnearby.ie` and `api.sellnearby.ie`
- [ ] All GitHub Actions secrets set for prod

### Domain & DNS

- [x] Web app domain `sellnearby.ie`
- [x] API domain `api.sellnearby.ie`
- [ ] Assets domain (R2 public URL or CDN) confirmed loading listing photos

---

## 5. Legal & compliance documentation

| Document | Pilot minimum | Public launch | Current status |
|----------|---------------|---------------|----------------|
| **Terms of Service** | Short beta terms (solicitor-reviewed) | Full Ireland consumer terms | ⚠️ Solicitor-ready draft published; not signed off |
| **Privacy Policy** | GDPR-aligned draft | Full policy + DPA with processors | ⚠️ Solicitor-ready draft + export/delete in settings |
| **Community Rules** | Published + enforced | Same + appeal process | ⚠️ Basic page ✅ |
| **Prohibited Items Policy** | Required for trust brand | Public + linked at listing create | ✅ |
| **Cookie Policy** | If analytics used | Banner + policy | ⚠️ Banner + `/cookies` (analytics gated on consent) |
| **Seller Agreement** | Stripe Connect ToS + platform seller terms | Formal seller terms | ⚠️ Implicit only |
| **Buyer checkout disclosures** | Platform fee, cashback, no escrow disclaimer | Same + refund policy | ⚠️ In the UI: fee, first-sale waiver, 48-hour card review, Card pay unavailable. Solicitor review still open. |
| **Cashback program terms** | Earn rules, expiry, caps | Legal wording on wallet page | ⚠️ UI copy; legal review needed |
| **Refund & dispute policy** | Manual ops doc (internal) | Public-facing | ⚠️ [Internal playbook](../runbooks/dispute-refund-playbook.md) ✅; public policy still draft on `/safety` |
| **GDPR** | Privacy contact + basic lawful basis | DPO/contact, ROPA, DPIA, erasure/export | ⚠️ Export + self-serve erasure; solicitor review still open |
| **PCI** | Stripe-hosted (SAQ A) | Same | ✅ Card data not stored |
| **VAT / tax** | Accountant advice for Ireland | Invoice / VAT registration if required | ❌ Business decision |
| **Age restriction** | 18+ if needed for certain categories | Terms clause | ⚠️ Not explicit |
| **Insurance** | Optional for pilot | Public liability / cyber | ❌ Business decision |
| **Stripe Connect compliance** | KYC via Stripe | Ongoing monitoring | ⚠️ Stripe handles KYC |

**Pilot legal minimum**

- [ ] Solicitor-reviewed beta Terms of Service
- [ ] Solicitor-reviewed Privacy Policy (GDPR baseline)
- [ ] Privacy contact email published
- [x] Internal dispute / refund playbook

**Public legal minimum**

- [ ] Full Terms, Privacy, Cookie, Prohibited Items policies **solicitor-signed** (pages already published as drafts; prohibited items ✅)
- [x] Cookie consent banner + `/cookies` published (analytics gated on env)
- [x] GDPR account deletion + data export (self-serve; solicitor pack still unsigned)
- [ ] Processor list (Stripe, Brevo or SendGrid, R2) documented in Privacy Policy
- [ ] VAT / tax position confirmed with accountant

---

## 6. Business & operations (non-code)

| Item | Pilot | Public | Notes |
|------|-------|--------|-------|
| **Business entity registered** (Ireland) | Must | Must | Ltd / sole trader |
| **Business bank account** | Must | Must | For Stripe reconciliation |
| **Stripe platform account** (live) | Must | Must | Connect platform profile complete |
| **Support email / contact** | Must | Must | `/contact` page exists |
| **Support SLA** (internal) | 24–48h manual | Published response times | ⚠️ Card disputes: 48h review in [playbook](../runbooks/dispute-refund-playbook.md) |
| **Dispute playbook** | Internal doc | Staff-trained | ✅ [dispute-refund-playbook.md](../runbooks/dispute-refund-playbook.md) |
| **Moderation staffing** | Founder + admin | Rotating coverage | Manual queue OK for pilot |
| **Incident response** | Runbooks read | On-call rotation | ⚠️ Runbooks ✅ |
| **Status page** | Nice | Must | ❌ |
| **Beta invite process** | Waitlist / codes | — | Your choice |
| **Marketing / SEO** | Minimal | Full | ⚠️ Phases 0–4 **live** on prod (robots/sitemap/llms.txt smoke ✅) — solid mid-market / near-enterprise tech, **not** full enterprise. Open: GSC/Bing/GA4, store sitemap entries, listing `next/image`, off-page. Trackers: [seo-audit Part 12](./seo-audit.md#part-12--november-2026-re-audit-snapshot) · [seo-operations](./seo-operations.md) |
| **App distribution** | PWA | PWA (+ native later) | PWA ✅ |

- [ ] Irish business entity registered
- [ ] Business bank account linked to Stripe
- [ ] Support inbox monitored daily during pilot
- [ ] Moderation queue owner assigned
- [ ] Beta invite / waitlist process defined

---

## 7. Pre-launch smoke test matrix

Run on **staging**, then **production** after each deploy. See also [troubleshooting](../troubleshooting.md).

> **Full pilot QA script** (steps, expectations, env differences, refunds, haram, sign-off): [pilot-testing.md](../runbooks/pilot-testing.md)

### Authentication & users

- [ ] Register → activation email → activate → login
- [ ] OTP login works
- [ ] Profile update + avatar upload to R2

### Listings & search

- [ ] Create listing with images → appears in browse + search
- [ ] Edit / mark sold / renew expired listing
- [ ] Boost purchase → badge + ranking bump
- [ ] Featured purchase → homepage featured section

### Commerce

- [ ] Seller completes Stripe Connect onboarding
- [ ] Buyer pays for listing → webhook → payment succeeded
- [ ] Seller sees earnings; buyer sees purchase + cashback grant
- [ ] Refund or dispute path tested manually once

### Trust

- [ ] Seller submits verification → admin approves → 8% fee applied
- [ ] Fast-track purchase → priority in admin queue
- [ ] Report listing → appears in admin moderation

### Admin

- [ ] Dashboard loads stats (incl. 7-day card vs chat/cash close mix)
- [ ] Ban user → user cannot pay
- [ ] Audit log records action
- [ ] Monetization settings save

### Infrastructure

- [x] `GET /api/health/ready` all dependencies green (checked 2026-11-29: DB, Redis, Meilisearch)
- [x] `GET /api/health/live` OK (checked 2026-11-29)
- [ ] `GET /api/health/queues` stable backlog
- [ ] Backup restore drill completed
- [ ] Rollback drill completed

---

## 8. Recommended launch paths

### Path A — Closed pilot (target: 2–3 weeks)

**Executable BEP week-0 checklist:** [path-a-bep-checklist.md](../runbooks/path-a-bep-checklist.md) (deploy → Stripe live → transactional email → R2 → smoke €1–€5 purchase). Then run [pilot-concierge-gtm.md](../runbooks/pilot-concierge-gtm.md) until ops cash BEP.

**Must complete before first paying user:**

1. [x] Production host is live (`sellnearby.ie` / `api.sellnearby.ie`) and is updated with `./infra/scripts/vps-update.sh`. Health probes OK on 2026-11-29. Confirm the running commit is the `main` you intend to invite sellers onto.
2. [ ] Stripe **live** + webhooks on prod URL
3. [ ] Transactional email (Brevo default, or SendGrid) + domain authentication
4. [ ] R2 prod bucket for images, including a successful listing photo (no 403)
5. [ ] Solicitor-reviewed **beta Terms + Privacy** (closed pilot may use the published drafts with known invitees; full sign-off before open Ireland)
6. [x] Internal dispute + refund playbook ([runbook](../runbooks/dispute-refund-playbook.md)); moderation still needs a daily queue owner
7. [ ] `RBAC_SEED_ENABLED=false`, secrets rotated. TLS on the public hostnames is already up.
8. [ ] Section 7 smoke test matrix green on prod
9. [ ] **Path A exit:** one live €1–€5 card purchase (expect **0%** platform fee on that seller’s first successful card sale), then refund via the playbook if needed

**Acceptable gaps for pilot:** FCM push, full blueprint category tree, wallet credit on listing checkout, vision moderation, full-journey browser E2E (auth Playwright smoke is already in CI), status page. Keyword filters, priority message, shop shelf / Keep Live, and the Card pay gate are already in code.

---

### Path B — Public Ireland launch (target: 6–10 weeks after pilot)

**Add on top of pilot:**

1. [ ] Full legal pack signed (Terms, Privacy, Cookie, refunds). Prohibited items page is already published.
2. [x] Keyword + category + filename enforcement in code. Remaining: vision (Phase E) and a prod hard-term smoke.
3. [ ] Full category tree migration (pilot browse is ten categories, including Mum & Baby and Freebies)
4. [x] GDPR: account deletion + data export
5. [ ] Sentry + Grafana alerts + status page
6. [ ] Load test to NFR targets
7. [ ] WCAG accessibility pass
8. [ ] Remove all stub / “coming soon” legal copy
9. [ ] 2–4 weeks pilot learnings incorporated

---

## 9. Quick scorecard

Qualitative, from the codebase and the live host. Not a load-test result.

| Area | Closed pilot | Public Ireland |
|------|----------------|----------------|
| Core marketplace (list, chat, search, storefronts) | Ready in code. Host health green (2026-11-29). | Ready in code |
| Payments and monetization | Ready in code, including the Connect gate and first-sale waiver. Live Stripe smoke still open. | Same, plus a public refund policy |
| Admin and moderation | Ready in code | Ready in code |
| Safety automation | Keywords, category flags, filename heuristics, and the public policy page are in code. Prod hard-term / banned-filename smoke still open. | Vision classification still missing |
| Legal and compliance | Drafts are published. Solicitor has not signed. | Not ready |
| NFR (perf, scale, observability) | Health checks and TLS are up. No load test, Sentry, or status page. | Not ready |
| Automation (CI, backups, alerts) | CI runs API + web tests, Playwright auth smoke, and Trivy. Backup cron and Grafana alerts still unchecked. | Not ready |

---

## 10. Decision log

| Date | Decision | Notes |
|------|----------|-------|
| 2026-06-27 | Checklist created | Consolidates FR/NFR, tools, legal, ops for pilot vs public launch |
| 2026-06-27 | Pilot before public | Closed beta with manual ops acceptable; public blocked on legal + safety automation |
| 2026-11-25 | Status refresh | Safety automation, priority message, commerce copy, categories, and the live OVH host were behind the July rows. Ops boxes for Stripe live, email, and R2 stay open until someone confirms them on the VPS. |
| 2026-11-29 | Ops accuracy pass | Marked host health verified; CI tests/Playwright already in `build.yml`; added shop shelf / Keep Live / reserve; clarified Compose vs K8s deploy; RBAC seed stays an open VPS confirm. Path A pipes still open. |
| 2026-12-11 | Capacity tracking | Added [capacity-and-scale-research.md](./capacity-and-scale-research.md); staged Pilot/Growth/Public NFR-S*; Pilot CCU ≤150 / active listings ≤15k; Public 10k/1M remain aspirational until load-tested. |

---

## Related docs

- [Feature catalog](../features/README.md)
- [Capacity and scale research](./capacity-and-scale-research.md)
- [Non-functional requirements](./non-functional-requirements.md)
- [Path A → BEP checklist](../runbooks/path-a-bep-checklist.md)
- [Concierge GTM](../runbooks/pilot-concierge-gtm.md)
- [Dispute & refund playbook](../runbooks/dispute-refund-playbook.md)
- [SEO audit & enterprise roadmap](./seo-audit.md)
- [SEO keyword priority & monthly checklist](./seo-operations.md)
- [OVH VPS deploy](../runbooks/ovh-vps-deploy.md)
- [Deploy runbook](../runbooks/deploy.md) (optional K8s)
- [Rollback runbook](../runbooks/rollback.md)
- [Restore backup runbook](../runbooks/restore-backup.md)
- [Troubleshooting](../troubleshooting.md)
- [Local development](../onboarding/local-development.md)
- [Dev credentials](../dev-credentials.md) (local/staging only — never use in prod)
