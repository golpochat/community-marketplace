# Capacity and scale research

> **Status:** Living research — engineering estimates, not load-test measurements  
> **Last updated:** 2026-12-11  
> **Audience:** founder, ops, engineering  
> **Companion targets:** [non-functional-requirements.md](./non-functional-requirements.md)  
> **Verification:** [launch-checklist.md](./launch-checklist.md) §2  
> **Ops:** [scaling.md](../runbooks/scaling.md) · [pilot-testing.md](../runbooks/pilot-testing.md) §15

---

## 1. Bottom line

**Host vs app caps:** the live OVH box is **VPS-2 2027 — 4 vCores, 8 GB RAM, 75 GB disk** (Gravelines). That is **shared** by Traefik, web, API, worker, Postgres, Redis, and Meilisearch. Separately, Compose **declares** API ≤ **1 CPU / 1 GB** and Postgres ≤ **1 GB** in `docker-compose.prod.yml` — those are service ceilings in the file, not the size of the VPS.

On the **current Compose pilot layout** (single API process, Redis 256MB, one BullMQ worker, shared 8 GB host), plan for a **comfortable** envelope of roughly:

| Metric | Comfortable (pilot) | Confidence |
|--------|---------------------|------------|
| Registered members | **1,000–2,000** | Estimate from auth paths + single-node layout |
| Concurrent users (CCU) | **50–150** | Estimate; Traefik/Nest 100 req/min/IP + single API process |
| Active listings | **5,000–15,000** | Estimate; Meili + feed cache + expiry jobs |

With **8 GB host RAM**, there is headroom to raise Compose service limits or turn on observability later — the pilot envelope above stays conservative until a load test measures real CCU.

**Dublin GTM** (~3–5 sellers/week, 10–30 listings in the wedge) sits well under this envelope.

**Public NFR targets** (10,000 CCU, 1M+ listings) remain **aspirational** until a baseline load test passes on a sized stack. Do not treat them as proven on today’s host.

---

## 2. Deploy reality

| Layer | Pilot (live path) | Optional / future |
|-------|-------------------|-------------------|
| Host | OVH **VPS-2 2027** — **4 vCores / 8 GB / 75 GB**, Gravelines (`sellnearby.ie`) | Larger VPS or multi-node |
| Orchestration | Docker Compose (`docker-compose.prod.yml`) | Kubernetes overlays under `infra/k8s/` |
| Edge | Traefik TLS + `api-chain` middleware | Same pattern / Ingress |
| Apps | `web` + `api` + `worker` (1 replica); Compose declares API **1 CPU / 1G** | HPA: API 2–10, web 2–8, worker 1–6 |
| Data | Postgres (Compose **1G** declare) + Redis **256MB** + Meilisearch on same VPS | Vertical scale, then replicas / dedicated nodes |
| Observability | Optional (omitted by default to save RAM) | Prometheus + Grafana + Loki — feasible on 8 GB if tuned |

SKU also recorded in [ovh-vps-deploy.md](../runbooks/ovh-vps-deploy.md). Verify whether Compose `deploy.resources` limits are **enforced** on this host with `docker stats` (plain Compose often ignores Swarm-style `deploy` limits unless compatibility/swarm is used).

```mermaid
flowchart TB
  subgraph host ["OVH VPS-2 2027: 4 vCPU / 8GB / 75GB"]
    subgraph edge [Edge]
      Traefik[Traefik rateLimit 100/min]
    end
    subgraph apps [Compose apps]
      Web[Next.js web]
      API["API declare 1 CPU / 1G"]
      Worker["Worker replicas 1"]
    end
    subgraph data [Data on same VPS]
      PG["Postgres declare 1G"]
      Redis["Redis 256MB noeviction"]
      Meili[Meilisearch]
    end
  end
  Traefik --> Web
  Traefik --> API
  API --> PG
  API --> Redis
  API --> Meili
  Worker --> Redis
  Worker --> PG
```

---

## 3. What to track (and why)

| Metric | Why include it | How to observe today |
|--------|----------------|----------------------|
| **Registered members** | Storage + auth/OTP/login audit growth; rarely the first cliff | Admin user counts; Postgres size |
| **CCU** (sessions generating API/WS traffic) | Bound by Traefik, Nest throttler, single API CPU/RAM | Traefik access logs; API CPU; WS connections |
| **Active listings** | Public browse/search + Meili index size | Admin stats; Meili index stats |
| **Total listings (all statuses)** | Expiry jobs, reindex, admin lists | Postgres counts by status |
| **Request rate + p95 latency** | SLO vs alerts; cliff detection | Prometheus `http_request_duration_seconds`; alert p95 > 2s |
| **BullMQ waiting depth** | Single worker, default concurrency ~1 | `/api/health/queues`; `bullmq_queue_waiting` |
| **Postgres / Redis / Meili RSS** | Hard Compose/memory ceilings | `docker stats`; Redis `INFO memory` |
| **WebSocket connections** | Chat is in-process; no documented connection cap | Gateway metrics / process connections |
| **Upload / image volume** | Sharp + memory under bursts (2MB API cap, 10 images/listing) | API RSS; R2 usage |
| **GTM weekly sellers / listings** | Business load vs technical envelope | Dublin onboarding runbooks |

---

## 4. Capacity register (staged envelopes)

Engineering judgment from Compose limits, rate limits, and code paths — **not** measured load tests.

| Stage | Members | CCU | Active listings | What must be true |
|-------|---------|-----|-----------------|-------------------|
| **Pilot** (Compose today) | ≤ 2,000 | ≤ 150 | ≤ 15,000 | Monitor; keep observability optional on tight VPS |
| **Growth** (tuned Compose / small K8s) | ≤ 25,000 | ≤ 800 | ≤ 120,000 | Prisma `connection_limit`, 2+ API, worker ≥2, Meili/PG RAM bumps |
| **Public NFR** | ~100k–200k+ | ≤ 10,000 | ≤ 1,000,000 | K8s HPA, Postgres vertical/replicas, Meili dedicated/HA, Socket.IO sticky + Redis adapter |

### How each load type behaves

#### Members / total users

- Stored in Postgres `users` with indexes on status and role. **No hard cap** on total members.
- Soft limits: OTP **5 sends / 10 min** per recipient; **5 verify attempts** per code; login **10 fails / email / 15 min** (20 / IP).
- Scale pressure appears as auth table growth and login latency — usually after tens of thousands of users, not at pilot size.

#### Concurrent users (CCU)

- Bound by Traefik **100 req/min avg, burst 200** (typical per client IP), Nest throttler **100 / 60s**, API Compose **1 CPU / 1G**, JWT access **15 min**.
- Chat: Socket.IO namespace `/chat` — **no connection cap**; fan-out is **in-process** (not `domain-events`). Multi-API without sticky sessions + Redis adapter will break chat.

#### Listings

- Indexed by status, seller, store, category, geo, `expiresAt`. Feeds paginate (default 20, feed max 50, global max 100). Feed cache TTL **60s** (Redis).
- Per-seller: default `sellerLimit` **5** (unverified); store slots default **1** (platform max 5). Max **10** images / listing; API upload cap **2MB**.
- Fraud velocity: new seller **5** listings / calendar day; rapid-create signal ≥3 / hour.
- Search: Meilisearch indexes `listings`, `users`, `categories`, `chat_threads`; reindex batches of **100** (listings) with optional embeddings; chat reindex `take: 5000`.

---

## 5. Hard limits inventory

| Layer | Limit | Scope | Risk if hit |
|-------|-------|-------|-------------|
| Traefik | 100 req/min avg, burst 200 | Per client IP (typical) | 429 / stalled SPA |
| Nest Throttler | 100 / 60s | Global (health/metrics/webhooks skipped) | 429 |
| OVH host | 4 vCores, 8 GB, 75 GB | Whole VPS (all containers) | Host OOM / disk full |
| API container | Compose declares 1 CPU, 1 GB | `api` service | Soft ceiling if enforced; else shares host |
| Postgres | Compose declares 1 GB | Shared DB | Soft ceiling if enforced; else shares host |
| Prisma pool | Default (unset) | Per API process | Exhausts Postgres under multi-API |
| Redis | 256 MB, `noeviction` | Cache + BullMQ | Write failures when full |
| Meilisearch | No Compose mem limit; K8s ≤2 GB | Search index | Slow search / OOM |
| Pagination | Max 100 (feeds 50) | API queries | Clients cannot over-fetch |
| Images | 10 × 2 MB (API) | Per listing | Upload 400 |
| Payments intents | 10 / user / SKU / day (default) | Buyer/seller | Checkout blocked |
| Notifications | 50 / user / hour; 200 / provider / min | Outbound | Dropped / delayed notifies |
| AI Marketing | 30 / seller / day; 15 / listing / day | Sellers | Tool 429 |
| BullMQ worker | 1 replica; concurrency ~1 | Background jobs | Backlog >100 alert |
| Listing expiry job | No batch `take` | All due rows | Memory spike on mass expiry |

---

## 6. Bottleneck ranking and scale triggers

| # | Bottleneck | Why it bites first | Signal |
|---|------------|--------------------|--------|
| 1 | Single API process | All HTTP + WS on 1 CPU / 1 GB | CPU >70%, RSS ~900 MB alert |
| 2 | Postgres + unset pool | No `connection_limit`; vertical only on Compose | Prisma wait / timeout |
| 3 | Meilisearch RAM vs index | Search speed tracks RAM/index ratio | Search p95 >150–500 ms |
| 4 | Single worker | Default concurrency 1; expiry/reindex share queue | `bullmq_queue_waiting` >100 for 10m |
| 5 | Redis 256 MB `noeviction` | Feeds + jobs + sessions compete | Redis OOM / write errors |
| 6 | WebSocket scale-out | No sticky / Redis adapter documented | Chat breaks with 2+ API pods |

### Scale-trigger playbook

| Band | When | Actions |
|------|------|---------|
| **Stay on Compose** | Members <2k · CCU <150 · active listings <15k | `docker stats`; health/queues; optional stop Grafana/Loki if VPS is tight |
| **Soft scale** | Approaching 5–10k members or 30–50k listings | Set Prisma `connection_limit`; bump Meili/Postgres RAM; `worker` replicas=2; batch listing expiry; raise Redis `maxmemory` carefully |
| **Hard scale** | Sustained hundreds+ CCU or catalog 100k+ | K8s HPA path; Postgres vertical/replicas; Meili dedicated node; Socket.IO sticky + Redis adapter |

Operator steps: [scaling.md](../runbooks/scaling.md).

---

## 7. Recommended stress-test matrix

NFR targets exist; [launch-checklist.md](./launch-checklist.md) marks them untested. Run before claiming readiness at each stage. **No k6/Artillery configs in-repo yet.**

| Scenario | Target load | Pass criteria (pilot) | Primary watch |
|----------|-------------|----------------------|---------------|
| Browse/search storm | 100 concurrent readers, 5 min | Search p95 < 500 ms (pilot); <150 ms goal later | Meili CPU/RAM, API |
| Listing create burst | 20 sellers × 10 creates/min | No 5xx; hard-filter 400s OK | API CPU, Postgres writes |
| Image upload burst | 10 parallel × 10 images | All ≤2 MB succeed; Sharp finishes | API memory, R2 |
| Chat fan-out | 50 threads, 2 msg/s | Delivery < 300 ms; no disconnect storm | WS gateway, Redis |
| Expiry avalanche | 5k listings expire same window | Job completes without OOM | Worker RSS, Postgres |
| Full reindex | All active listings | Batches of 100 finish; search healthy | Meili + worker queue depth |

---

## 8. NFR vs reality

| ID | Target (Public) | Status on Compose pilot |
|----|-----------------|-------------------------|
| NFR-S1 Concurrent users | 10,000 | Aspirational — not validated; pilot envelope ≤150 CCU |
| NFR-S2 Horizontal API scaling | HPA 2–10 pods | Exists in K8s only; Compose = 1 API |
| NFR-S3 Listing catalog | 1M+ | Schema OK; jobs/index paths not proven |
| NFR-S4 Search index | 1M+ docs | Meili can store; RAM/ops not sized |
| NFR-P1 Read p95 | < 200 ms | Alert threshold today is **2s** |
| NFR-P4 Search p95 | < 150 ms | Depends on Meili RAM ratio |
| NFR-A1 Uptime SLA | 99.9% | No public SLA / status page yet |
| NFR-O4 Metrics dashboard | Prometheus + Grafana | Stack optional; dashboards incomplete |

Canonical staged targets: [non-functional-requirements.md](./non-functional-requirements.md).

---

## 9. Open tracker

| ID | Item | Why | Status | Owner |
|----|------|-----|--------|-------|
| CAP-1 | Record live OVH VPS-2 vCPU/RAM/disk in OVH runbook | Compose caps alone understate host headroom | **Done** (2026-12-11: VPS-2 2027 · 4 vCores · 8 GB · 75 GB) | Ops |
| CAP-2 | Set Prisma `connection_limit` (and document) | Required before 2+ API processes | Open | Eng |
| CAP-3 | Batch listing expiry job | Unbounded `findMany` risks OOM on mass expiry | Open | Eng |
| CAP-4 | Socket.IO sticky sessions + Redis adapter | Required before multi-API chat | Open | Eng |
| CAP-5 | Baseline load test (pilot matrix §7) | Evidence for NFR / launch checklist | Open | Eng |
| CAP-6 | Grafana dashboards for API/Meili/PG/queues | Alerts exist; dashboards sparse | Open | Ops |
| CAP-7 | Enable observability stack on VPS when RAM allows | Pilot omits by default; **8 GB host** makes this realistic if core stack stays lean | Open | Ops |

---

## 10. Changelog

| Date | Change |
|------|--------|
| 2026-12-11 | Initial living research: pilot envelope, hard limits, bottlenecks, stress matrix, CAP tracker; reconciles pilot-testing numbers with aspirational NFR-S* |
| 2026-12-11 | CAP-1 closed: recorded OVH **VPS-2 2027** (4 vCores, 8 GB, 75 GB, Gravelines). Clarified host RAM vs Compose-declared API/Postgres limits. |

---

## Related

- [Non-functional requirements](./non-functional-requirements.md)
- [Launch checklist](./launch-checklist.md)
- [Scaling runbook](../runbooks/scaling.md)
- [Pilot testing](../runbooks/pilot-testing.md)
- [OVH VPS deploy](../runbooks/ovh-vps-deploy.md)
- [Deployment architecture](../architecture/deployment-architecture.md)
- [Infrastructure](../infrastructure/README.md)
- [API security (rate limits)](../security/api-security.md)
