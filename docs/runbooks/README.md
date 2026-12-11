# Operational Runbooks

Step-by-step procedures for deployments and incidents.

**Pilot / production start here (Compose on OVH):**

| Runbook | Description |
|---------|-------------|
| **[Pilot kickoff](./pilot-kickoff.md)** | Closed pilot: deploy, Stripe, email, invite users |
| **[Pilot VPS day-by-day](./pilot-vps-day-by-day.md)** | Granular checklist: R2, email, Stripe, deploy |
| **[Pilot testing](./pilot-testing.md)** | Full QA matrix: what to test, expect, options, sign-off |
| **[OVH VPS deploy](./ovh-vps-deploy.md)** | Docker deploy on OVH for `sellnearby.ie` |
| **[Pilot feedback](./pilot-feedback.md)** | Google Form setup, invite copy, check-in scripts |
| **[Dispute & refund playbook](./dispute-refund-playbook.md)** | 48h card review, refunds, cash out of scope, bans |
| **[Path A → BEP checklist](./path-a-bep-checklist.md)** | Week-0 pipes: deploy, Stripe live, transactional email (Brevo default), R2, €1–€5 smoke |
| **[Concierge GTM](./pilot-concierge-gtm.md)** | Dublin wedge: verify → Connect → first card sale → ops BEP |
| **[Search Console & Bing](./seo-search-console.md)** | GSC verify, sitemap submit, Bing import, optional GA4 env |

**Other:**

| Runbook | Description |
|---------|-------------|
| [Troubleshooting](../troubleshooting.md) | Local dev: ports, API, DB, Prisma, Docker |
| [Deploy](./deploy.md) | Optional K8s-oriented deploy notes (not primary for pilot) |
| [Rollback](./rollback.md) | Revert a bad deployment (Compose: `api` / `web` / `worker`) |
| **[Unified account rollback](./unified-account-rollback.md)** | Git tag `pre-unified-account-v1`, VPS redeploy, DB notes |
| [Restore backup](./restore-backup.md) | Disaster recovery |
| [Scaling](./scaling.md) | Compose + K8s horizontal scaling & capacity |
| [Capacity & scale research](../product/capacity-and-scale-research.md) | Pilot envelope, hard limits, scale triggers |

## On-call quick reference

```bash
# Health (Compose / VPS)
curl https://api.<domain>/api/health/ready
curl https://api.<domain>/api/health/live

# Queue depth
curl https://api.<domain>/api/health/queues

# Optional K8s (if used)
kubectl rollout status deployment/<prefix>-api -n <namespace>
```

## Escalation

1. Check Grafana alerts (error rate, latency, queue backlog) if observability is enabled
2. Review API logs
3. Rollback if user-facing regression
4. Restore from backup if data corruption
