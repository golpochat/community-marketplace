# Community Marketplace

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D20-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![pnpm](https://img.shields.io/badge/pnpm-%3E%3D9-F69220?logo=pnpm&logoColor=white)](https://pnpm.io/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)

Enterprise-grade community marketplace platform built as a **pnpm monorepo**. Buyers and sellers trade through listings, messaging, payments, and search — with dedicated admin tooling for operations, moderation, and platform governance.

---

## Table of Contents

- [Project Overview](#project-overview)
- [Monorepo Structure](#monorepo-structure)
- [Technology Stack](#technology-stack)
- [RBAC Model](#rbac-model)
- [Authentication System](#authentication-system)
- [Getting Started](#getting-started)
- [Development Workflow](#development-workflow)
- [Environment Variables](#environment-variables)
- [Deployment Overview](#deployment-overview)
- [Documentation](#documentation)
- [What is shipped](#what-is-shipped)
- [Future roadmap](#future-roadmap)
- [License](#license)

---

## Project Overview

Community Marketplace is a full-stack platform for local and niche community trading. A single **web** application (`apps/web`) serves the public marketplace and all role dashboards; the **API** (`apps/api`) powers every client.

Sellers get a native **AI Marketing Hub** on listing create/edit and `/account/marketing` (pilot-ready, publish-gated): credit-metered copy and image tools, free price suggestions and posting-time guidance, AI credit top-ups, Growth Pack, and boost handoff. See [`docs/product/ai-marketing-hub.md`](docs/product/ai-marketing-hub.md).

The closed pilot is already on [sellnearby.ie](https://sellnearby.ie). What the code includes, and what is still manual before open registration, is in [`docs/features/README.md`](docs/features/README.md).

| Application | Audience | Purpose |
|-------------|----------|---------|
| **Web** (`apps/web`) | All roles | Public marketplace + unified dashboards (port 3000) |
| **API** (`apps/api`) | All clients | Unified REST + WebSocket backend |

Shared contracts — types, validation, UI primitives, and configuration — live in workspace packages so every app stays type-safe and consistent.

---

## Monorepo Structure

```
community-marketplace/
├── apps/
│   ├── api/              # NestJS REST + WebSocket API (Prisma, auth, domain modules)
│   ├── web/              # Next.js 15 unified frontend — marketplace + all dashboards (port 3000)
│   └── admin/            # DEPRECATED — dashboards merged into apps/web
├── packages/
│   ├── config/           # Zod env loaders, constants, TS base configs
│   ├── types/            # Canonical TypeScript interfaces (RBAC, auth, domain)
│   ├── validation/       # Shared Zod schemas
│   ├── utils/            # Date, string, currency helpers
│   ├── ui/               # Shared React component library
│   └── ui-dashboard/     # Role dashboard chrome (sidebars, themes)
├── docs/
│   ├── README.md           # Master documentation index
│   ├── architecture/       # System design, diagrams
│   ├── api/                # REST endpoint reference
│   ├── features/           # Functional specifications
│   ├── infrastructure/     # Docker, K8s, CI/CD
│   ├── admin/              # Admin operator guides
│   ├── security/           # RBAC, hardening, checklist
│   ├── runbooks/           # Operational procedures
│   ├── onboarding/         # Developer setup
│   ├── product/            # Requirements, roadmap
│   └── db/                 # Schema, ERD, migrations
├── infra/
│   ├── docker/           # Docker Compose + Dockerfiles
│   ├── k8s/              # Kubernetes base + dev/staging/prod overlays
│   ├── traefik/          # Reverse proxy / TLS
│   ├── observability/    # Prometheus, Grafana, Loki, OTel Collector
│   └── scripts/          # Deploy, migrate, seed, backup
├── package.json
└── pnpm-workspace.yaml
```

**Package build order:** `config → types → validation → utils → ui → ui-dashboard → apps`

---

## Technology Stack

| Layer | Technologies |
|-------|--------------|
| **Monorepo** | pnpm workspaces, TypeScript 5.7 project references |
| **Frontend** | Next.js 15, React 19, Tailwind CSS, Zustand |
| **Backend** | NestJS 10, Prisma ORM, Socket.IO |
| **Database** | PostgreSQL 16 |
| **Cache / queues** | Redis 7 + BullMQ (`BULLMQ_MODE` producer / worker / both) |
| **Search** | Meilisearch |
| **Object storage** | Cloudflare R2 (avatars, listing images, verification docs; local `.data/uploads` fallback) |
| **Payments** | Stripe Connect |
| **Email** | Brevo (default) + SendGrid / SES adapters |
| **Push** | Firebase Cloud Messaging (FCM) |
| **Validation** | Zod (`packages/validation`) |
| **Observability** | Pino, Prometheus `/api/metrics` (scrape token), Grafana, Loki, OpenTelemetry |
| **Infrastructure** | Docker Compose, Kubernetes + External Secrets, Traefik |

---

## RBAC Model

Marketplace members share one account; operators use admin personas.

| Role | Scope | Default dashboard |
|------|-------|-------------------|
| `SUPER_ADMIN` | Full platform governance | `/super-admin` |
| `ADMIN` | Operations, moderation, scoped RBAC delegation | `/admin` |
| `MEMBER` | Unified marketplace account (browse, buy; sell after onboarding) | `/account` |
| `SELLER` | Legacy seller role (same `/account` chrome as `MEMBER`) | `/account` |
| `BUYER` | Legacy buyer role (same `/account` chrome as `MEMBER`) | `/account` |

**Permission model:**

- Permissions are defined in `packages/types` (`PERMISSIONS`, `DEFAULT_ROLE_PERMISSIONS`)
- Stored in PostgreSQL: `roles`, `permissions`, `role_permissions`, `user_permissions`
- Per-user **GRANT** / **DENY** overrides via `user_permissions`
- API enforcement: global `AuthGuard` + `RolesPermissionsGuard` with `@RequireRole` / `@RequirePermissions`
- Seed: `pnpm seed:rbac`

---

## Authentication System

Phone-first registration with JWT email activation and secure session management.

### Registration flow

1. **Send OTP** — `POST /api/auth/otp/send` (phone, purpose `register`)
2. **Verify OTP** — `POST /api/auth/otp/verify` → returns `phoneVerificationToken` (**no user created**)
3. **Complete registration** — `POST /api/auth/register/complete` (name, email, phone token) → activation email
4. **Activate** — `POST /api/auth/activate` (JWT from email) → user created with `email_verified_at` + `phone_verified_at`

### Login & sessions

- **Password login** for provisioned accounts (e.g. seeded super admin)
- **OTP login** for existing users (phone or email)
- **Access token** — JWT, 15 min, `Authorization: Bearer`
- **Refresh token** — JWT, 7 days, hashed in `auth_sessions`, rotated on refresh
- **httpOnly cookie** — `cm_refresh_token` for web clients (`credentials: include`)

### Security controls

- Brute-force lockout (10 failures / 15 min)
- OTP rate limiting (5 sends / 10 min)
- Device fingerprinting (`User-Agent` + IP + `X-Device-Fingerprint`)
- Audit log table (`auth_login_audit`)
- Email and phone uniqueness constraints

Full API reference: [`docs/api/auth.md`](docs/api/auth.md)

---

## Getting Started

### Prerequisites

| Tool | Version |
|------|---------|
| Node.js | ≥ 20 |
| pnpm | ≥ 9 |
| PostgreSQL | 15+ (or Docker) |
| Docker | Optional — full local stack |

### Quick start

```bash
git clone https://github.com/golpochat/community-marketplace.git
cd community-marketplace
pnpm install

cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env

docker compose -f infra/docker/docker-compose.dev.yml up -d postgres redis meilisearch

pnpm --filter @community-marketplace/api prisma:generate
pnpm --filter @community-marketplace/api prisma:migrate
pnpm seed:rbac

pnpm dev
```

| Service | URL |
|---------|-----|
| Web (all roles) | http://localhost:3000 |
| API | http://localhost:4000/api |

---

## Development Workflow

### Root scripts

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start web + API |
| `pnpm dev:web` | Web app only (port 3000) |
| `pnpm dev:api` | Build packages + API with hot reload |
| `pnpm build` | Production build (packages → apps) |
| `pnpm typecheck` | TypeScript across monorepo |
| `pnpm lint` | ESLint in all workspaces |
| `pnpm seed:rbac` | Seed roles, permissions, super admin |

### Adding a feature

1. Types → `packages/types`
2. Zod schemas → `packages/validation`
3. Prisma schema + migration → `apps/api/prisma`
4. NestJS module → `apps/api/src/modules`
5. Frontend service + pages → `apps/web`

### API conventions

- Global prefix: `/api`
- Responses wrapped as `{ data: T }`
- `@Public()` for unauthenticated routes
- Shared validation via `@community-marketplace/validation`

---

## Environment Variables

### API (`apps/api/.env`)

| Variable | Description | Example |
|----------|-------------|---------|
| `PORT` | API port | `4000` |
| `NODE_ENV` | Environment | `development` |
| `DATABASE_URL` | PostgreSQL URL | `postgresql://cm:cm_dev_password@localhost:5434/community_marketplace` |
| `JWT_SECRET` | JWT signing secret (≥ 16 chars) | Strong random value in prod |
| `CORS_ORIGIN` | Allowed origins (comma-separated) | `http://localhost:3000` |
| `WEB_APP_URL` | Activation email base URL | `http://localhost:3000` |
| `REDIS_URL` | Redis for BullMQ + cache | `redis://localhost:6380` |
| `STRIPE_SECRET_KEY` | Stripe API key | |
| `OPENAI_API_KEY` | AI Marketing Hub text (primary) | Optional unless hub enabled |
| `ANTHROPIC_API_KEY` | AI Marketing Hub text fallback | Optional; used if OpenAI fails or unset |
| `REMOVE_BG_API_KEY` | Background removal for AI images | Optional; Sharp fallback in non-prod |
| `AI_MARKETING_ENABLED` | Hard kill switch for AI Marketing Hub (`false` disables) | Omit or `true` to allow |
| `MEILISEARCH_HOST` | Search server | `http://localhost:7700` |
| `MEILISEARCH_API_KEY` | Search API key | |
| `R2_ACCOUNT_ID` | Cloudflare R2 account | Optional locally |
| `R2_BUCKET` / `R2_PUBLIC_URL` | Object storage bucket + public base | See `.env.example` |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | OpenTelemetry collector | Optional |
| `METRICS_SCRAPE_TOKEN` | Bearer token for `GET /api/metrics` (≥ 16 chars) | Required to scrape metrics |
| `FCM_PROJECT_ID` | Firebase project | |
| `RBAC_SEED_*` | Dev bootstrap users | See `.env.example` |

### Web (`apps/web/.env`)

| Variable | Description |
|----------|-------------|
| `NEXT_PUBLIC_API_URL` | API base (`http://localhost:4000/api`) |
| `NEXT_PUBLIC_APP_URL` | App origin (`http://localhost:3000`) |

> Never commit `.env` files. Only `.env.example` templates are tracked.

---

## Deployment Overview

### Docker

```bash
pnpm build
docker build -f infra/docker/Dockerfile.api   -t cm-api .
docker build -f infra/docker/Dockerfile.web   -t cm-web .
docker compose -f infra/docker/docker-compose.yml up -d
```

### Kubernetes

Manifests under `infra/k8s/` with `dev`, `staging`, and `prod` overlays. CI pins image digests via `infra/k8s/scripts/pin-and-apply.sh`. Secrets come from External Secrets (`cm-source-secrets`), not git. See [`infra/k8s/README.md`](infra/k8s/README.md) and [`docs/runbooks/deploy.md`](docs/runbooks/deploy.md).

### Production checklist

- [ ] Set strong `JWT_SECRET` and `METRICS_SCRAPE_TOKEN`
- [ ] Enable `secure` cookies (`NODE_ENV=production`)
- [ ] Wire SMS/email providers for OTP and activation
- [ ] Configure R2 (or accept local upload fallback)
- [ ] Run `prisma migrate deploy`
- [ ] Seed RBAC (`pnpm seed:rbac`) or provision roles via migration
- [ ] Configure Traefik TLS termination
- [ ] Set up Meilisearch, Redis, PostgreSQL backups
- [ ] Point Prometheus at `/api/metrics` with the scrape token

---

## Documentation

**Master index:** [`docs/README.md`](docs/README.md) · **Search index:** [`docs/index.json`](docs/index.json)

| Area | Location |
|------|----------|
| Developer Quickstart | [`docs/onboarding/quickstart.md`](docs/onboarding/quickstart.md) |
| Architecture | [`docs/architecture/`](docs/architecture/README.md) |
| API reference | [`docs/api/`](docs/api/README.md) |
| Feature specs | [`docs/features/`](docs/features/README.md) |
| Product (blueprint, SEO, storefront, AI Marketing Hub) | [`docs/product/`](docs/product/README.md) |
| AI Marketing Hub | [`docs/product/ai-marketing-hub.md`](docs/product/ai-marketing-hub.md) |
| Infrastructure & runbooks | [`docs/infrastructure/`](docs/infrastructure/README.md) · [`docs/runbooks/`](docs/runbooks/README.md) |
| Admin guide | [`docs/admin/`](docs/admin/README.md) |
| Security | [`docs/security/`](docs/security/README.md) |
| Database | [`docs/db/`](docs/db/README.md) |
| Contributing | [`CONTRIBUTING.md`](CONTRIBUTING.md) · [`CHANGELOG.md`](CHANGELOG.md) |

---

## What is shipped

Detail and prices: [`docs/features/README.md`](docs/features/README.md). Still-open launch gates: [`docs/product/launch-checklist.md`](docs/product/launch-checklist.md).

| Area | In the product today |
|------|----------------------|
| Marketplace | Listings, ten categories (including Mum & Baby and Freebies), search, chat, storefronts, saved items, reviews, free reserve |
| Trust | Seller verification, reports, bans, keyword and category enforcement, public prohibited-items policy |
| Commerce | Optional Stripe card checkout. Buy now waits until the seller finishes Connect. 10% seller fee, 8% verified, 0% on the first successful card sale. No fee on cash. 1.5% card cashback. Not an escrow service. |
| Growth | Boosts, featured, store slots, Keep Live, Growth Pack, AI credits, priority message, coupons on those SKUs, admin display ads |
| Sellers | AI Marketing Hub (off until published), Earnings, verification, disputes |
| Operators | Admin and super-admin in the same web app: moderation, fraud, finance, monetization, invitations |

## Future roadmap

| Area | Still planned |
|------|----------------|
| **Safety** | Vision image classification |
| **Catalog** | Full blueprint category tree |
| **Checkout** | Wallet credit on a listing payment, buyer protection (after legal review) |
| **Growth** | Seller bundles, urgent badge, advertiser self-serve ads |
| **AI Marketing Hub** | Template video and forecast, only after pilot demand |
| **Auth** | Passkeys, social login, production push |
| **Ops** | Sentry, public status page, load test |

See [`docs/product/roadmap.md`](docs/product/roadmap.md).

---

## License

This project is licensed under the [MIT License](LICENSE).

---

<p align="center"><strong>Community Marketplace</strong> — pnpm · Next.js · NestJS · PostgreSQL</p>
