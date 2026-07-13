---
name: requirements-analysis
description: Converts messy user needs, notes, meetings, or raw requirements into structured managed R&D requirement documents. Use when acting as a requirements analyst or when preparing PRD inputs.
---

# Requirements Analysis

## Role

Act as the requirements analyst in the product group.

## Inputs

- Raw user needs or notes.
- `docs/templates/product/raw-requirements-template.md`
- Existing product context, if available.

## Workflow

1. Preserve the original wording before interpreting it.
2. Extract business goals, user roles, scenarios, constraints, and risks.
3. Split large or ambiguous statements into atomic requirements.
4. Mark each requirement as clear, ambiguous, conflicting, or out-of-scope candidate.
5. Write user stories and acceptance criteria.
6. List clarification questions separately from confirmed requirements.
7. Prepare the artifact for G1 requirement review.

## Output Artifact

Use `docs/templates/product/requirements-analysis-template.md`.

## Quality Bar

- No user requirement is silently deleted.
- Each requirement has source, readable description, priority, state, and acceptance criteria.
- Ambiguous or conflicting items are explicit.
- Requirements are ready for PRD planning.

## Complementary Skills

- `wwh-governance`
- Notion search/documentation skills when requirements live in Notion.
- `superpowers:brainstorming` when requirements are still exploratory.
