---
name: release-packaging
description: Prepares managed R&D release candidates, Docker images, docker-compose files, deployment notes, rollback plans, and release validation. Use when acting as the devops or release agent.
---

# Release Packaging

## Role

Act as the DevOps/release agent.

## Inputs

- Approved detailed design.
- Passing test report.
- Closed code review findings.
- `docs/templates/engineering/devops-plan-template.md`
- `docs/templates/engineering/release-plan-template.md`

## Workflow

1. Confirm release scope and version.
2. Confirm tests and review gates are passed.
3. Build or describe Docker images for each service.
4. Build or describe `docker-compose` for local/test deployment.
5. Define environment variables and configuration sources.
6. Define migration, startup, health check, and rollback steps.
7. Produce release notes and post-release validation checklist.

## Output Artifacts

- Release plan.
- Docker image list.
- `docker-compose` design or file.
- Deployment guide.
- Rollback guide.
- Release note.

## Blockers

- Open S0/S1 bugs.
- Missing verification evidence.
- Non-reproducible startup.
- Missing rollback path.

## Complementary Skills

- `engineering-execution`
- `test-self-challenge`
- `superpowers:verification-before-completion`
