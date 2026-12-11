# Non-Functional Requirements

> **Status:** Living — v0.2  
> **Last updated:** 2026-12-11  
> **Capacity research:** [capacity-and-scale-research.md](./capacity-and-scale-research.md)  
> **Verification:** [launch-checklist.md](./launch-checklist.md) §2

Pilot / Growth / Public columns for scalability are **staged envelopes**. Public numbers remain aspirational until a baseline load test passes. Methodology and hard limits live in the capacity research doc — do not duplicate long analysis here.

## Performance

| ID | Requirement | Target (SLO) | Pilot note |
|----|-------------|--------------|------------|
| NFR-P1 | API p95 response time (read) | < 200 ms | Alert threshold on stack today is p95 > 2s; not load-tested |
| NFR-P2 | API p95 response time (write) | < 500 ms | Not load-tested |
| NFR-P3 | WebSocket message delivery | < 100 ms | Not measured |
| NFR-P4 | Search query response | < 150 ms | Depends on Meili RAM/index; pilot stress may use < 500 ms pass bar |
| NFR-P5 | Web Lighthouse performance score | ≥ 85 | Verify on prod homepage |

## Scalability

| ID | Requirement | Pilot | Growth | Public | Notes |
|----|-------------|-------|--------|--------|-------|
| NFR-S1 | Concurrent users (CCU) | ≤ 150 | ≤ 800 | 10,000 | Public aspirational; Compose single API today |
| NFR-S2 | Horizontal API scaling | 1 process (Compose) | 2+ API / tuned Compose or small K8s | HPA 2–10 pods | K8s HPA defined; not primary pilot path |
| NFR-S3 | Listing catalog (active) | ≤ 15,000 | ≤ 120,000 | 1M+ | Schema OK; jobs/index unproven at Public |
| NFR-S4 | Search index size | Sized to pilot catalog | Sized to growth catalog | 1M+ documents | Meili RAM must track index size |

Comfortable pilot band (ops shorthand): **~1–2k members**, **~50–150 CCU**, **~5–15k active listings**. See [capacity-and-scale-research.md](./capacity-and-scale-research.md).

## Availability & reliability

| ID | Requirement | Target |
|----|-------------|--------|
| NFR-A1 | Uptime SLA | 99.9% (Public; no status page yet) |
| NFR-A2 | RPO (data loss) | < 1 hour |
| NFR-A3 | RTO (recovery) | < 4 hours |
| NFR-A4 | Automated health checks | All services (`/live`, `/ready`, `/queues`) |

## Security

| ID | Requirement | Target |
|----|-------------|--------|
| NFR-SEC1 | TLS everywhere | HTTPS only in prod |
| NFR-SEC2 | JWT access token expiry | 15 minutes |
| NFR-SEC3 | Password minimum length | 8 characters |
| NFR-SEC4 | OTP rate limiting | 5 **sends** / 10 min per recipient; 5 **verify** attempts per code |
| NFR-SEC5 | Admin IP allowlist | Traefik middleware |
| NFR-SEC6 | Secrets management | K8s secrets / vault (pilot: Compose `.env.prod`) |
| NFR-SEC7 | OWASP Top 10 compliance | Required |

## Maintainability

| ID | Requirement | Target |
|----|-------------|--------|
| NFR-M1 | Monorepo with shared packages | pnpm workspaces |
| NFR-M2 | TypeScript strict mode | All packages |
| NFR-M3 | API documentation | OpenAPI + markdown |
| NFR-M4 | Infrastructure as code | Docker + K8s manifests |

## Accessibility & UX

| ID | Requirement | Target |
|----|-------------|--------|
| NFR-U1 | WCAG compliance | Level AA |
| NFR-U2 | PWA installable | apps/web |
| NFR-U3 | Mobile responsive | All client apps |

## Observability

| ID | Requirement | Target |
|----|-------------|--------|
| NFR-O1 | Structured logging | JSON logs |
| NFR-O2 | Distributed tracing | OpenTelemetry |
| NFR-O3 | Error tracking | Sentry or equivalent |
| NFR-O4 | Metrics dashboard | Prometheus + Grafana (optional on small VPS) |

## Related

- [Capacity and scale research](./capacity-and-scale-research.md)
- [Launch checklist](./launch-checklist.md)
- [Scaling runbook](../runbooks/scaling.md)
- [API security](../security/api-security.md)
