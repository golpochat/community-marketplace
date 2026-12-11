# Runbook: Scaling

> **Primary path today:** OVH Docker Compose. Kubernetes HPA is optional / future.  
> **Capacity rationale:** [capacity-and-scale-research.md](../product/capacity-and-scale-research.md)

## OVH Compose (pilot / current production)

**Host:** VPS-2 2027 — **4 vCores / 8 GB / 75 GB** (Gravelines). See [ovh-vps-deploy.md](./ovh-vps-deploy.md).

Comfortable envelope: **~1–2k members**, **~50–150 CCU**, **~5–15k active listings**. Soft/hard scale triggers are in the capacity research doc. Compose may declare API **1 CPU / 1G** and Postgres **1G** — confirm enforcement with `docker stats`.

### Observe

```bash
cd /opt/sellnearby/infra/docker
docker compose -f docker-compose.prod.yml --env-file .env.prod ps
docker stats --no-stream
curl -sS https://api.sellnearby.ie/api/health/ready
curl -sS https://api.sellnearby.ie/api/health/queues
```

Watch: API CPU/RSS, Postgres RSS, Redis memory, Meilisearch RSS, `bullmq` waiting depth.

### Vertical / replica bumps (Compose)

| Change | How | When |
|--------|-----|------|
| API headroom | Raise `deploy.resources.limits` for `api` in `docker-compose.prod.yml`, recreate | CPU >70% or RSS near 900 MB sustained |
| Postgres / Meili RAM | Raise Postgres limit; give Meili more host RAM (no Compose limit today) | Slow queries / search p95 climb |
| Workers | Set `worker` `deploy.replicas: 2` (or `docker compose up -d --scale worker=2` if compatible) | `bullmq_queue_waiting` > 100 for 10+ minutes |
| Redis | Raise `maxmemory` in `infra/docker/redis.conf` carefully (`noeviction`) | Redis write errors / memory pressure |

After edits: rebuild/recreate affected services, then smoke login + `/api/health/ready`.

### Before multi-API on Compose/K8s

Do **not** run 2+ API processes for chat until Socket.IO sticky sessions + Redis adapter are in place (CAP-4 in capacity research).

---

## Kubernetes HPA

HPAs defined in `infra/k8s/base/hpa.yaml` (optional path):

| Deployment | Min | Max | Metric |
|------------|-----|-----|--------|
| api | 2 | 10 | CPU 70% |
| web | 2 | 8 | CPU 70% |
| worker | 1 | 6 | CPU 75% |

```bash
kubectl get hpa -n community-marketplace
kubectl describe hpa api-hpa -n community-marketplace
```

## Manual scale (K8s)

```bash
kubectl scale deployment/prod-api --replicas=5 -n community-marketplace
kubectl scale deployment/prod-worker --replicas=3 -n community-marketplace
```

## When to scale workers

Monitor `bullmq_queue_waiting` metric. Scale workers when:

- Waiting jobs > 100 for 10+ minutes
- Reindex jobs backlog growing

## Data layer

| Service | Scaling approach |
|---------|------------------|
| PostgreSQL | Vertical scale or read replicas (future) |
| Redis | Increase memory; cluster for HA (future) |
| Meilisearch | Dedicated node; horizontal replicas |

## Related

- [Capacity and scale research](../product/capacity-and-scale-research.md)
- [Non-functional requirements](../product/non-functional-requirements.md)
- [Infrastructure](../infrastructure/README.md)
- [OVH VPS deploy](./ovh-vps-deploy.md)
- [Deploy](./deploy.md)
