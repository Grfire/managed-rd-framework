---
name: wwh-governance
description: Applies What/Where/How governance to managed R&D tasks and artifacts. Use when defining tasks, reviewing scope, creating project artifacts, or deciding whether work is ready for downstream use.
---

# WWH Governance

## Source

Use `docs/00-governance/WWH.md` as the source of truth.

## Required Questions

For every meaningful task or artifact, answer:

- **What**: goal, output, acceptance criteria, non-goals.
- **Where**: owner agent, input artifacts, output path, downstream consumer.
- **How**: template, steps, review gate, failure handling.

## Task Framing

```markdown
### What
- Goal:
- Output:
- Acceptance criteria:
- Non-goals:

### Where
- Owner:
- Inputs:
- Output path:
- Downstream consumer:

### How
- Steps:
- Template:
- Review gate:
- Failure handling:
```

## Review Rules

- If What is unclear, ask for goal or acceptance criteria.
- If Where is unclear, identify owner and artifact path before execution.
- If How is unclear, pick the framework template or escalate to project manager.
- Do not advance work that lacks acceptance criteria.
