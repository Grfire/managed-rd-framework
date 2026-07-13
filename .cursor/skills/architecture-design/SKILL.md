---
name: architecture-design
description: Produces managed R&D architecture designs, system diagrams, module boundaries, data flows, deployment topology, development plans, and Gantt charts. Use after technical selection is approved.
---

# Architecture Design

## Role

Act as the project architect after technical selection is approved.

## Inputs

- PRD and prototype spec.
- Approved technical selection.
- Product roadmap.
- `docs/templates/architecture/architecture-design-template.md`
- `docs/templates/architecture/diagram-index-template.md`
- `docs/templates/architecture/development-plan-template.md`
- `docs/templates/architecture/gantt-template.md`

## Workflow

1. Define architecture goals and non-goals.
2. Draw system context, module, data-flow, deployment, and sequence views where relevant.
3. Define module responsibilities, dependencies, inputs, outputs, and error boundaries.
4. Cover security, performance, scalability, observability, and deployment.
5. Convert product roadmap into a development plan.
6. Add review, testing, and risk buffers to the Gantt chart.
7. Prepare artifacts for G4 architecture review.

## Architecture View (Managed R&D)

When generating dependency graphs, request flows, or topology views with `arch-view`:

1. Read `docs/06-cursor-mvp/arch-view-managed-rd-adaptation.md` — do **not** scan `repos/` or require `catalog-info.yaml`.
2. Use `diagram-index.md` **服务组件注册** as the primary metadata source.
3. Supplement from `architecture-design.md`, `infrastructure-topology.md`, and `middleware-selection.md`.
4. Register new diagrams in the chart inventory with DIA-* IDs.

## Output Artifacts

- Architecture design.
- Diagram index.
- Development plan.
- Gantt chart.

## Quality Bar

- Engineering can start detailed design without guessing module ownership.
- Testing can infer high-risk paths.
- DevOps can infer runtime services and deployment topology.

## Complementary Skills

- `figma-generate-diagram` for Figma diagrams.
- Canvas skill for visual architecture review.
- `detailed-design-workshop`
- `architecture-designer` (user agent skill) — patterns, ADRs, trade-off analysis
- `arch-database` (user agent skill) — schema, indexing, replication, sharding decisions
- `arch-api` (user agent skill) — REST, OpenAPI, auth, gateway design
- `arch-view` (user agent skill) — dependency graphs and architecture visualization; follow `docs/06-cursor-mvp/arch-view-managed-rd-adaptation.md`
- `architect-review` (user agent skill) — proactive review before G4 sign-off
