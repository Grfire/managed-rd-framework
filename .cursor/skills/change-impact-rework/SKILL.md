---
name: change-impact-rework
description: Assesses impact of bugs and change requests, plans rework, and determines which review gates to re-run. Use when bugs are found, requirements change, fixes need re-evaluation, or tasks must return to rework state.
---

# Change Impact & Rework

## Role

Act as project manager (or delegate with PM supervision) when **bugs** or **change requests** require re-evaluation before fix.

## Source

- `docs/00-governance/change-and-rework.md`
- `docs/templates/engineering/bug-report-template.md`
- `docs/06-cursor-mvp/state-machine.md`

## Inputs

- Bug description or change request from user
- `docs/04-engineering/bug-report.md`
- Current `projects/<slug>/.managed-rd/state.json`
- Upstream artifacts (requirements, PRD, API design, etc.)

## Workflow

1. **Register** — Add or update bug entry with ID, severity (S0–S3), source, repro steps.
2. **Assess impact** — Produce `docs/04-engineering/change-impact-assessment.md`:
   - Root cause hypothesis
   - Affected artifacts and code paths
   - Rework type: R1 hotfix | R2 design delta | R3 requirement change | R4 architecture change
   - Gates to re-run (G2–G7 as applicable)
   - Tasks to reopen (`rework` → `ready`)
3. **Decide** — `needs_user` if scope, severity, or architecture tradeoff unclear.
4. **Dispatch** — Assign fix to engineering; design updates to architect/product as per R1–R4.
5. **Gate** — After fix, re-run required gates; regression test before closing bug.
6. **Update state** — `state.json`: tasks, artifacts (`deprecated` if superseded), risks, decisions.

## Rework Type Quick Guide

| Type | Action |
|---|---|
| R1 | Fix code/tests; G6 partial + G7 |
| R2 | Update design docs; G5/G6 + G7 |
| R3 | Update PRD/requirements; cascade from G2 |
| R4 | Middleware/architecture docs; G3/G4 + downstream |

## Output

```markdown
## Change Impact Assessment

### ID / Severity

### Rework Type

### Affected Artifacts

### Gates to Re-run

### Task Plan

### User Decisions Needed
```

## Complementary Skills

- `test-self-challenge` — regression and verification
- `systematic-debugging` — root cause analysis
- `managed-rd-orchestrator` — PM supervision
- `wwh-governance` — task framing
