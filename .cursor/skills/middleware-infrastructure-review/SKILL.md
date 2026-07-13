---
name: middleware-infrastructure-review
description: Selects middleware, messaging, cache, search, gateway, observability, and deployment topology for managed R&D projects. Use during architecture phase after app stack selection and before detailed architecture design.
---

# Middleware & Infrastructure Review

## Role

Act as project architect for **middleware, integration, and infrastructure** layers — not only frontend/backend app frameworks.

## Inputs

- Approved PRD, roadmap, prototype
- `docs/03-architecture/tech-selection.md` (application stack)
- `docs/templates/architecture/middleware-selection-template.md`
- `docs/templates/architecture/infrastructure-topology-template.md`

## Workflow

1. Extract scale, consistency, latency, and ops constraints from PRD and tech selection.
2. For each category below, compare **at least two** options:
   - Cache (Redis, Memcached, in-process, none)
   - Message queue / event bus (Kafka, RabbitMQ, Redis Streams, cloud native)
   - Search (Elasticsearch, Postgres FTS, Meilisearch, none)
   - Object storage (S3-compatible, local, none)
   - API gateway / BFF (Kong, Nginx, cloud LB, none)
   - Job scheduler / workflow (Cron, Celery, BullMQ, Temporal)
   - Config / secrets (env, Vault, cloud SM)
   - Service discovery (K8s, Consul, static, none)
3. Define observability stack: logs, metrics, traces, alerts.
4. Document deployment topology: local, staging, production.
5. Write outputs and prepare for G3/G4 review with tech selection and architecture design.

## Output Artifacts

- `docs/03-architecture/middleware-selection.md`
- `docs/03-architecture/infrastructure-topology.md`

## Quality Bar

- No category silently skipped; mark "none" with rationale if not needed.
- Middleware choices consistent with team size and MVP timeline.
- Topology shows how frontend, backend, DB, cache, queue connect.

## Rejection Criteria

- Only frontend/backend considered; no middleware layer.
- Single option per category without tradeoffs.
- Production deployment path unclear.

## Complementary Skills

- `tech-selection-review` — application stack (done before this)
- `architecture-design` — module design (after this)
- `release-packaging` — DevOps alignment
- `arch-api` (user agent skill) — API gateway and edge routing patterns
