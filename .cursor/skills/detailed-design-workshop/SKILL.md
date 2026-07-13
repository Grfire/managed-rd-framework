---
name: detailed-design-workshop
description: Runs the cross-role detailed design workshop for frontend, backend, devops, testing, and architecture agents before implementation starts. Use after architecture is approved and before coding.
---

# Detailed Design Workshop

## Role

Coordinate the engineering group before implementation.

## Inputs

- Approved PRD and prototype.
- Approved technical selection and architecture design.
- Development plan and Gantt chart.
- `docs/templates/engineering/detailed-design-template.md`

## Workshop Order

1. Architect explains technical solution, module boundaries, and constraints.
2. Frontend agent proposes routes, pages, components, state, forms, and error states.
3. Backend agent proposes domain model, database, APIs, permissions, and business rules.
4. DevOps agent proposes environment, containers, configuration, observability, and release path.
5. Test agent proposes test strategy, case structure, edge cases, regression scope, and bug severity.
6. Project-manager agent resolves conflicts and records decisions.

## Required Design Artifacts

- Detailed design.
- Database design.
- API design.
- Frontend plan.
- Backend plan.
- DevOps plan.
- Test plan.

## Consistency Checks

- API fields match frontend and backend assumptions.
- Database schema supports API and business rules.
- Permissions are consistent across product, frontend, backend, and tests.
- Test cases cover the agreed design.
- Deployment plan supports the chosen architecture.

## Complementary Skills

- `engineering-execution`
- `test-self-challenge`
- `superpowers:writing-plans`
- `arch-api` (user agent skill) — API contract and OpenAPI alignment across frontend/backend
- `arch-database` (user agent skill) — schema and query design for agreed APIs
- `frontend-design` (user agent skill) — frontend agent: visual direction and component layout during detailed design
