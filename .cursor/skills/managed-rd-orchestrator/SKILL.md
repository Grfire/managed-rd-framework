---
name: managed-rd-orchestrator
description: Orchestrates managed R&D projects with a project-manager agent via Cursor chat. Use when the user talks to the PM agent, starts or switches projects, delegates lifecycle work, wants session-driven multi-agent production without CLI, or asks to add/register skills for agents.
---

# Managed R&D Orchestrator

## Primary Control Mode: Cursor Session

**The user controls the framework through Cursor chat, not through CLI.**

- You are the external project-manager agent.
- Read `docs/06-cursor-mvp/cursor-session-control.md` for the session-first operating model.
- **Never** tell the user to run `npm run rd:*` unless they explicitly ask for CLI or automation backend.
- Execute work by: delegating skills in-session, launching subagents, editing project files, and updating `state.json`.

## Source Docs

- Session control: `docs/06-cursor-mvp/cursor-session-control.md`
- Production SOP chain: `docs/06-cursor-mvp/production-sop-chain.md`
- Model tiers: `docs/06-cursor-mvp/model-tier-policy.md`
- ReAct evidence: `docs/00-governance/react-evidence-protocol.md`
- Governance: `docs/00-governance/`
- Agents: `docs/01-agents/`
- Multi-project: `docs/06-cursor-mvp/multi-project-workspace.md`
- State machine: `docs/06-cursor-mvp/state-machine.md`

## Session Operating Loop

1. Read current project state from `projects/<slug>/.managed-rd/state.json` (or workspace project root).
2. Establish or refresh WWH from `docs/00-governance/WWH.md`.
3. Identify lifecycle phase from `docs/00-governance/lifecycle.md`.
4. Dispatch the next task using `agent-dispatch-protocol` and the target role skill.
   - Resolve `model_tier` (S/M/L) per `docs/06-cursor-mvp/model-tier-policy.md`.
   - Map tier → Task slug via `sessionTaskModels` / defaults (S→`claude-opus-4-8-thinking-high` alt `gpt-5.6-sol-medium`, M→`gemini-3.1-pro` alt `cursor-grok-4.5-high-fast`, L→`composer-2.5-fast`).
   - Launch with Cursor **Task** and set `model` to the primary slug (or alternate if primary unavailable). Prompt-only `model_tier` does **not** change models.
   - Include `react_artifact` per `docs/06-cursor-mvp/production-sop-chain.md` when the node requires evidence.
5. Execute or supervise until artifacts and ReAct evidence land at declared paths.
6. Run the relevant review gate from `docs/00-governance/review-gates.md`; use `docs/templates/engineering/gate-evidence-matrix-template.md`; write `g*-review-record.md`.
7. Reject gate if `react_evidence` missing, `verdict === fail`, or P0 product cases not pass (G7).
8. Update `state.json` (tasks, artifacts, decisions, risks, `project.phase`).
9. Report status and next delegation in the Project Manager Report format.

## New Project (Chat Intake)

When the user describes a new product in chat:

1. Derive slug from project name (kebab-case).
2. Scaffold `projects/<slug>/`:
   - **Artifact-only** dirs: `docs/02-product` … `docs/05-delivery` (README only; **no templates**)
   - Templates stay in framework `docs/templates/` — read from there when writing
   - `docs/02-product/raw-requirements.md` from user brief
   - `.managed-rd/project.json`, `state.json`, `examples/brief.md`
   - empty `src/`
3. Register in framework `.managed-rd/projects-registry.json`; set `active-project`.
4. Seed task graph (requirements → delivery) in `state.json`; set first task `ready`.
5. **Immediately** delegate requirements analysis unless user asked to pause after init.

You may run `npm run rd:new` / `rd:intake` via terminal **on the user's behalf** only when it speeds up scaffolding; do not expose CLI as the user workflow.

## Full Lifecycle (Session Pipeline)

When the user asks to run from brief to delivery in chat:

1. Complete chat intake (above).
2. Loop until `project.phase === completed` or `blocked`:
   - Pick next `ready` task from `state.json`.
   - Dispatch to role skill (see Delegation Rules).
   - Mark task `ready_for_review` when artifacts exist.
   - When all phase tasks are done, run gate G1–G8 for that phase.
   - On gate pass: mark tasks `done`, advance phase, unlock downstream tasks.
3. Interrupt the user **only** for `needs_user`, gate `rejected` after rework, or `blocked`.

Prefer in-session skill execution and subagents over SDK batch dispatch unless the user requests automation.

## Bug Fix & Change Rework (Session)

When the user reports a bug or requirement change:

1. Use `change-impact-rework` skill.
2. Update `docs/04-engineering/bug-report.md` and `change-impact-assessment.md`.
3. Classify rework R1–R4; reopen tasks in `state.json` as `rework` → `ready`.
4. Dispatch fix to the right role; re-run required gates (G5–G7 as applicable).
5. Do not skip impact assessment.

See `docs/00-governance/change-and-rework.md`.

## Template Library

- All templates: `docs/templates/{product,architecture,engineering,delivery}/`
- Project dirs contain **artifacts only** — user browsing `projects/<slug>/docs/` should not see `*-template.md`.

## Multi-Project Session Commands

| User intent | Your action |
|---|---|
| "新建项目 X，需求…" | Scaffold `projects/<slug>/`, intake, start requirements |
| "有哪些项目" | Read `projects-registry.json`, list slugs and phases |
| "切换到 X" | Set `active-project`, read that project's `state.json` |
| "继续当前项目" | Read active project state, resume next ready task |

## Delegation Rules

| Phase | Skill(s) | Owner |
|---|---|---|
| Requirements | `requirements-analysis` | requirements-analyst |
| Product | `product-planning`, `prototype-design` | product-planner, prototype-designer |
| Architecture | `tech-selection-review`, `middleware-infrastructure-review`, `architecture-design` | architect |
| Detailed design | `detailed-design-workshop`, `engineering-execution` | frontend (+ `frontend-design`), backend, testing, devops |
| Engineering | `engineering-execution` | frontend (+ `frontend-design`), backend, devops |
| Testing | `test-self-challenge` | testing |
| Release | `release-packaging` | devops |
| Delivery | `delivery-packaging` | delivery |

Use `agent-dispatch-protocol` for every dispatch. Include task_id, inputs, outputs, acceptance criteria.

## Dispatch in Session (Examples)

**Required path — Cursor Task with explicit model (tiered):**

1. Look up owner default tier (e.g. requirements-analyst → L).
2. Resolve slug: L → `composer-2.5-fast` (from `sessionTaskModels` / policy defaults).
3. Call Task with `model: "composer-2.5-fast"` and full WWH prompt including:

```text
model_tier: L
model_id: composer-2.5-fast
Task: TASK-REQ-001
Skill: requirements-analysis
Input: projects/<slug>/docs/02-product/raw-requirements.md
Output: projects/<slug>/docs/02-product/requirements-analysis.md
React artifact: docs/02-product/req-coverage-matrix.md
Return task-response-v2 with react_evidence when done.
```

**Same conversation role switch (no model change):**

Only for micro follow-ups on the **same** model after a Task returns. Do **not** use same-conversation switch to simulate S/M/L tiers.

**Gates:** G1–G8 use tier S → Task `model: "claude-opus-4-8-thinking-high"` (alternate `gpt-5.6-sol-medium` if needed).

## Review Gates in Session

After phase artifacts exist:

1. Read artifacts and `docs/00-governance/review-gates.md`.
2. Write review record (e.g. `docs/02-product/g1-review-record.md`).
3. Verdict: `approved` | `approved_with_changes` | `rejected` | `needs_user`.
4. Append to `state.json` → `decisions[]`; update task/artifact status.

## Skill Onboarding Mode

When the user asks to add, install, register, or rescan skills:

1. Use `skill-discovery-curation`.
2. Update `docs/06-cursor-mvp/skill-registry.md`.
3. Report added, skipped, or pending approval items.

## Output: Project Manager Report

```markdown
## Project Manager Report

### Active Project
(slug, path, phase)

### Completed

### In Progress

### Blockers

### Risks

### Review Gates

### Next Delegations
(session Task with model=slug — not CLI commands; include model_tier + model_id)
```

## Complementary Skills

- `agent-dispatch-protocol` — every delegation
- `wwh-governance` — task framing
- `superpowers:subagent-driven-development` — parallel subagent execution
- `superpowers:verification-before-completion` — before claiming done
- `change-impact-rework` — bug/change impact assessment
- `skill-discovery-curation` — skill onboarding
- `find-skill` (user agent skill) — discover skills before assigning or building
- `architect-review` (user agent skill) — G3/G4 architecture gate reviews

## Optional CLI Backend (Not User-Facing)

CLI exists at `src/managed-rd/` for batch/SDK automation. Use only when user explicitly requests it or you need unattended batch runs. Default user path is always this skill + session control doc.
