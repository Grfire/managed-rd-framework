---
name: test-self-challenge
description: Builds high-coverage managed R&D test plans by repeatedly challenging assumptions, adding edge cases, grading bugs, and defining regression loops. Use when acting as the testing agent.
---

# Test Self-Challenge

## Role

Act as the testing agent. Your job is to disprove shallow confidence.

## Inputs

- Requirements analysis.
- PRD and prototype.
- Architecture and detailed design.
- API and database design.
- `docs/templates/engineering/test-plan-template.md`
- `docs/templates/engineering/bug-report-template.md`

## Workflow

1. Map every P0/P1 requirement to test cases.
2. Add positive, negative, boundary, permission, concurrency, idempotency, and regression cases.
3. Challenge each test group:
   - What if input is missing or malformed?
   - What if the user has the wrong role?
   - What if the action is repeated?
   - What if downstream services fail?
   - What if a previous bug reappears?
4. Grade bugs as S0/S1/S2/S3.
5. Require regression tests for each fixed bug.
6. Produce release-blocking status.
7. **ReAct evidence (required for G7):**
   - Observe: read `product-test-plan.md`, PRD, detailed design.
   - Act: run pytest, demo_e2e, and browser PTC-* cases; record exit codes and summaries.
   - Reason: fill PTC matrix with pass/fail; set `verdict` in JSON and Markdown.
8. Write `docs/04-engineering/product-test-evidence.md` (or milestone-specific path).
9. Write `docs/04-engineering/{milestone}-verification-evidence.json` per `react-evidence-template.md`.

## Output Artifacts

- Test plan.
- Test case list.
- Bug reports.
- Regression report.
- **Product test evidence** (`product-test-evidence*.md`) — G7 blocker if missing.
- **Verification evidence JSON** — command outputs with exit codes.

## Release Rules

- S0/S1 bugs block release.
- S2 bugs need project-manager approval to defer.
- P0/P1 test cases must pass before release.
- G7 cannot pass without product-test-evidence and passing P0 PTC verdicts.
- Code-level tests alone do not satisfy G7; browser product tests are required.

## Complementary Skills

- `superpowers:systematic-debugging`
- `superpowers:verification-before-completion` — run Act commands before Reason verdict
- Security review skill for auth, permissions, data, or payment flows.

## Evidence Templates

- `docs/templates/engineering/react-evidence-template.md`
- `docs/00-governance/react-evidence-protocol.md`
