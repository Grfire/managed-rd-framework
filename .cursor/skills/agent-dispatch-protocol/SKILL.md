---
name: agent-dispatch-protocol
description: Creates structured task requests and task responses for managed R&D subagents. Use before dispatching product, architecture, engineering, testing, release, or delivery tasks to another agent.
---

# Agent Dispatch Protocol

## Source

Use `docs/01-agents/agent-communication-protocol.md`.
Model tiers: `docs/06-cursor-mvp/model-tier-policy.md`.

## Before Dispatch

Confirm the task includes:

- `task_id`
- sender and target agent
- lifecycle phase
- `model_tier` (S | M | L)
- `model_id` — concrete Cursor Task slug from `sessionTaskModels` (required for session Task dispatch)
- WWH block
- input artifacts
- expected outputs
- `react_artifact` path when the SOP node requires evidence
- `verification_commands` for engineering/testing tasks
- acceptance criteria
- constraints and forbidden actions

## Resolve model_id (session)

```text
tier = task.modelTier OR defaultTierByOwner[owner]
model_id = sessionTaskModels[tier] OR policy defaults (primary):
  S → claude-opus-4-8-thinking-high   (alt: gpt-5.6-sol-medium)
  M → gemini-3.1-pro                  (alt: cursor-grok-4.5-high-fast)
  L → composer-2.5-fast
```

Use primary by default. If primary is unavailable or user requests failover, use the alternate from `sessionTaskAlternates`.

Then call Cursor **Task** with `model: <model_id>`. Never rely on prompt text alone to switch models.

If the desired slug is not in the Task allowlist, do not invent a substitute — report available slugs and ask the user.

## Dispatch Template (v2)

```json
{
  "task_id": "",
  "from": "project-manager",
  "to": "",
  "phase": "",
  "model_tier": "M",
  "model_id": "gemini-3.1-pro",
  "wwh": {
    "what": "",
    "where": "",
    "how": ""
  },
  "inputs": [],
  "outputs": [],
  "react_artifact": "",
  "verification_commands": [],
  "acceptance_criteria": [],
  "constraints": []
}
```

SOP node definitions: `docs/06-cursor-mvp/production-sop-chain.md`.

## Response Requirements (task-response-v2)

Ask the subagent to return JSON or structured markdown including:

- `schema`: `task-response-v2`
- `status`: done | ready_for_review | blocked | failed
- `summary`
- `artifacts` (paths)
- `model_id_used` (echo the Task model slug)
- `react_evidence`:
  - `observe`: upstream paths read
  - `act`: `{ command, exit_code, summary }[]`
  - `reason`: `{ verdict, gaps, blockers }`
  - `traceability` (when applicable)
- `risks`, `blockers`, `next_recommendations`

Write `react_evidence` to `react_artifact` when the task specifies one.

Protocol: `docs/00-governance/react-evidence-protocol.md`. Template: `docs/templates/engineering/react-evidence-template.md`.

## Supervision Rules

- If response status is `blocked`, route to the project manager agent.
- If response status is `ready_for_review`, verify `react_artifact` exists and passes before running the gate.
- If `react_evidence.reason.verdict` is `fail` or any `act.exit_code !== 0`, reject and request rework.
- If response artifacts are missing, reject and request rework.
- If session Task was launched without `model`, treat as protocol failure and re-dispatch with `model_id`.
