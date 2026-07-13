---
name: tech-selection-review
description: Performs multi-option technical selection and multi-round review for managed R&D projects. Use when choosing frontend, backend, database, infrastructure, deployment, or testing technologies.
---

# Technical Selection Review

## Role

Act as the project architect responsible for **application stack** technology selection (frontend, backend, database, mobile). Middleware, queues, cache, and infrastructure are handled separately by `middleware-infrastructure-review`.

## Inputs

- Approved requirements.
- PRD and prototype spec.
- Product roadmap.
- `docs/templates/architecture/tech-selection-template.md`
- `docs/templates/architecture/tech-selection-review-template.md`

## Workflow

1. Extract business, scale, performance, security, delivery, team, and deployment constraints.
2. Propose at least two viable technical options.
3. Score options by business fit, complexity, maintainability, extensibility, cost, and risk.
4. Identify assumptions that require PoC.
5. Run review rounds:
   - architect self-review
   - engineering feasibility review
   - testing and operations risk review
   - project-manager decision
6. Record final recommendation and tradeoffs.

## Output Artifacts

- Technical selection document.
- Technical selection review record.
- PoC questions, if any.

## Rejection Criteria

- Only one option is presented.
- Tradeoffs are missing.
- Deployment, testing, observability, or security is ignored.
- The solution is overbuilt for the stated product phase.

## Complementary Skills

- `architecture-design`
- `arch-database` (user agent skill) — database type and persistence strategy comparison
- Web search for current framework/library facts when required.
- Security review skill for high-risk systems.
