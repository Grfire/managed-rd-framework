---
name: engineering-execution
description: Guides managed R&D implementation for frontend, backend, devops, and test agents from approved detailed design through review and verification. Use when executing engineering tasks.
---

# Engineering Execution

## Preconditions

- Requirements, PRD, prototype, technical selection, architecture, and detailed design are approved.
- Task has WWH, owner, input artifacts, output artifacts, and acceptance criteria.

## Workflow

1. Map the task to requirement IDs, feature IDs, design IDs, and test IDs.
2. Write or update tests before implementation where practical.
3. Implement the smallest coherent change.
4. Run focused verification.
5. Update affected docs or status artifacts.
6. Prepare code review using `docs/templates/engineering/code-review-template.md`.
7. Route discovered defects through `docs/templates/engineering/bug-report-template.md`.

## Role-Specific Outputs

- Frontend: screens, components, state handling, frontend tests. Use `frontend-design` (user agent skill) when implementing or restyling UI for distinctive visual quality.
- Backend: services, APIs, migrations, backend tests.
- DevOps: environment, Dockerfiles, compose, deployment scripts.
- Test: test cases, results, regression notes, bug reports.

## Quality Gates

- No implementation without a linked design.
- No completion claim without verification evidence.
- No release candidate with open S0/S1 bugs.

## Complementary Skills

- `superpowers:test-driven-development`
- `superpowers:subagent-driven-development`
- `superpowers:requesting-code-review`
- `superpowers:verification-before-completion`
- `code-review` (user agent skill) — PR checklists for logic, security, performance, and maintainability
- `frontend-design` (user agent skill) — frontend agent only: aesthetic direction, typography, motion, design tokens when building UI
