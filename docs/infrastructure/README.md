# Infrastructure — Community Marketplace

> **Category:** Infrastructure · **See also:** [Runbooks](../runbooks/README.md) · [Deployment architecture](../architecture/deployment-architecture.md)

Enterprise-grade deployment, observability, and operations reference.

## Architecture overview

```mermaid
flowchart TB
  subgraph edge [Edge]
    Traefik[Traefik TLS + middleware]
  end
  subgraph apps [Applications]
    Web[Next.js Web :3000]
    API[NestJS API :4000]
    Worker[BullMQ Worker :4001]
  end
  subgraph data [Data layer]
    PG[(PostgreSQL)]
    Redis[(Redis)]
    Meili[(Meilisearch)]
    R2[(Cloudflare R2)]
  end
  subgraph obs [Observability]
    Prom[Prometheus]
    Graf[Grafana]
    Loki[Loki]
    OTel[OTel Collector]
  end
  Traefik --> Web
  Traefik --> API
  API --> PG
  API --> Redis
  API --> Meili
  Worker --> Redis
  Worker --> PG
  API --> R2
  API --> OTel
  Prom --> API
  Graf --> Prom
```

## Docker

| Image | Dockerfile | Purpose |
|-------|------------|---------|
| API | `infra/docker/Dockerfile.api` | NestJS multi-stage build |
| Web | `infra/docker/Dockerfile.web` | Next.js standalone (marketplace + all dashboards) |
| Worker | `infra/docker/Dockerfile.worker` | BullMQ background jobs |
| Redis | `infra/docker/Dockerfile.redis` | Custom redis.conf + AOF |
| Meilisearch | `infra/docker/Dockerfile.meilisearch` | Search engine |
| Admin (legacy) | `infra/docker/Dockerfile.admin` | **Deprecated** — do not deploy for new work |

**Compose:** `docker-compose.dev.yml` (local) · `docker-compose.prod.yml` (pilot/prod) — **no admin service**

**Health:** `GET /api/health/live` · `GET /api/health/ready` · `GET /api/metrics` (scrape token)

## Kubernetes

Optional / future scaffolding:

```
infra/k8s/base/ + overlays/dev | staging | prod
```

App images are `*:unpinned` in git. CI runs `infra/k8s/scripts/pin-and-apply.sh` so apply uses registry digests. Secrets come from External Secrets (`cm-source-secrets`), not `CHANGE_ME` manifests. **Pilot production uses Docker Compose on OVH** — see [ovh-vps-deploy.md](../runbooks/ovh-vps-deploy.md).

## Feature flags

| Flag | Purpose |
|------|---------|
| `ADS_SYSTEM_ENABLED` / `NEXT_PUBLIC_ADS_SYSTEM_ENABLED` | Ads master kill switch |
| `ADS_PREVIEW_MODE` / `NEXT_PUBLIC_ADS_PREVIEW_MODE` | Empty placement shells |
| `displayAdsEnabled` / `boostsEnabled` / `featuredEnabled` / `aiMarketingEnabled` | `platform_settings` publish toggles |
| `AI_MARKETING_ENABLED` | AI Marketing Hub |
| `OTP_PILOT_MODE` / `NEXT_PUBLIC_OTP_PILOT_MODE` | SMS pilot only — log phone OTP / show SMS banner; email OTPs still send via Brevo |
| `SENDMODE_API_KEY` / `SENDMODE_SENDER_ID` | Sendmode phone OTP; sender ID defaults to `SellNearby`. Live send requires `OTP_PILOT_MODE=false` |

## CI/CD

| Workflow | Trigger |
|----------|---------|
| `build.yml` | PR / push |
| `deploy-dev.yml` | `develop` branch |
| `deploy-staging.yml` | `main` branch |
| `deploy-prod.yml` | Manual with confirmation |

## Secrets, logging, queues, R2, security, backups

See sections in this doc's extended reference — full detail preserved from Feature 12 implementation:

- **Secrets:** Compose/env secrets, GitHub Actions secrets, `packages/config` Zod validation, `rotate-secrets.sh`
- **Logging:** Pino (API), Traefik JSON access logs, Loki aggregation
- **Monitoring:** Prometheus + Grafana + alerts (`infra/observability/`)
- **Queues:** BullMQ with `BULLMQ_MODE` producer/worker split
- **R2:** `user-avatars/`, `listing-images/`, `verification-documents/`, `system-assets/` (admin dashboard shows approximate prefix usage; single upload ≤ 2MB)
- **Backups:** nightly `pg_dump` CronJob, `pg_basebackup` + WAL archive for PITR (`restore-backup.md`), `infra/scripts/backup.sh`

## Operational runbooks

| Procedure | Document |
|-----------|----------|
| OVH / Compose deploy | [runbooks/ovh-vps-deploy.md](../runbooks/ovh-vps-deploy.md) |
| Deploy (K8s notes) | [runbooks/deploy.md](../runbooks/deploy.md) |
| Rollback | [runbooks/rollback.md](../runbooks/rollback.md) |
| Restore backup | [runbooks/restore-backup.md](../runbooks/restore-backup.md) |
| Scale services | [runbooks/scaling.md](../runbooks/scaling.md) |
| Capacity & tolerance research | [product/capacity-and-scale-research.md](../product/capacity-and-scale-research.md) |

## Quick reference

```bash
docker compose -f infra/docker/docker-compose.dev.yml up -d
pnpm --filter @community-marketplace/api start:worker
curl localhost:4000/api/health/ready
```
