# Gate Registry

Canonical gate definitions for Managed R&D. **Code source:** `src/managed-rd/gate-registry.ts`. All other docs and dashboards must reference this table.

## Runtime gates (by project phase)

| Gate ID | Phase | Review record | Covers doc gates | Next phase |
|---|---|---|---|---|
| G1 | requirements | `docs/02-product/g1-review-record.md` | G1 | product_design |
| G2 | product_design | `docs/02-product/g2-review-record.md` | G2 | architecture |
| G3 | architecture | `docs/03-architecture/g3-review-record.md` | G3, G4 (merged in MVP) | detailed_design |
| G5 | detailed_design | `docs/04-engineering/g5-review-record.md` | G5 | engineering |
| G6 | engineering | `docs/04-engineering/g6-review-record.md` | G6 | testing |
| G7 | testing | `docs/04-engineering/g7-review-record.md` | G7 | release |
| G8 | release | `docs/04-engineering/g8-release-review-record.md` | G8 (release portion) | delivery |
| G8 | delivery | `docs/05-delivery/g8-delivery-review-record.md` | G8 (delivery portion) | completed |

## Verdict vocabulary

| Verdict | Passing? | Meaning |
|---|---|---|
| `approved` | yes | Proceed without changes |
| `approved_with_changes` | yes | Proceed; track conditions |
| `rejected` | no | Block pipeline; rework required |
| `needs_user` | no | Block pipeline; await user/PM decision (includes SDK fail-closed) |

Defined in `docs/00-governance/review-gates.md` and enforced by `src/managed-rd/gates.ts`.

## Dashboard mapping

Dashboard rows G1–G8 follow `review-gates.md`. Runtime decisions resolve by `(gateId, phase)` from `state.decisions[]`. Doc gate G4 shares the G3 architecture-phase decision until G4 is split into its own runtime gate.

## Task DAG

`npm run rd:intake` generates **20** tasks (`TASK-REQ-001` … `TASK-DEL-001`). See `src/managed-rd/task-blueprint.ts` and `docs/06-cursor-mvp/production-sop-chain.md`.

## P1: Rework and iteration (schema v2)

| Feature | Module | CLI |
|---|---|---|
| Gate conditions → rework tasks | `src/managed-rd/rework.ts` | auto on `approved_with_changes` |
| Change impact R1–R4 | `rework.ts` | `npm run rd:rework -- --file <assessment.md>` |
| M2.x iteration chain | `src/managed-rd/iteration.ts` | `npm run rd:spawn-iteration -- --iteration M2.5` |
| Product test JSON schema | `src/managed-rd/evidence-schema.ts` | enforced at G7 |
| State file lock | `src/managed-rd/state-lock.ts` | wraps `loadState` / `saveState` |

## P2: Context, human gates, security, telemetry

| Feature | Module / Hook | CLI / behavior |
|---|---|---|
| Upstream context injection | `context-bundle.ts` → `prompts.ts` | auto in task/gate prompts |
| REQ-ID traceability | `traceability.ts` → `evidence.ts` | G1/G2/G7 evidence validation |
| Iteration gate auto-run | `iteration-gates.ts` → `pipeline.ts` | after iteration tasks ready |
| Manual gate approval | `gate-approval.ts` | `npm run rd:approve-gate` |
| List blocked gates | `gate-approval.ts` | `npm run rd:blocked-gates` |
| Shell guard fail-closed | `guard-shell-command.js` | `failClosed: true`; `MANAGED_RD_SHELL_FAIL_CLOSED` |
| Sensitive path guard | `guard-sensitive-path.js` | warns on `.env` / credentials edits |
| Session telemetry | `iteration-gates.ts` (readSessionTelemetry) | dashboard Telemetry section |
| Delivery export decision | `docs/05-delivery/export-toolchain.md` | Pandoc primary path |

Allowlist risky commands via `.managed-rd/shell-allowlist.txt` (one substring per line).

## P3: Delivery export and dashboard watch

| Feature | Module | CLI |
|---|---|---|
| Pandoc delivery export | `export-delivery.ts` | `npm run rd:export-delivery` |
| Export manifest + SHA-256 | `export-delivery.ts` | `.managed-rd/delivery-export-manifest.json` |
| G8 delivery export gate | `gates.ts` → `validateDeliveryExports()` | auto at delivery G8 |
| Dashboard file watch | `dashboard.ts` | `npm run rd:dashboard -- --watch` |
