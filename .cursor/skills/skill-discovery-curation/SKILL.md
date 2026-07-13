---
name: skill-discovery-curation
description: Discovers, evaluates, and assigns useful skills to managed R&D agent roles. Use when adding open-source skills, mapping existing Cursor skills to roles, or improving the project skill registry.
---

# Skill Discovery Curation

## Purpose

Use this skill to keep the managed R&D skill system extensible without making roles messy.

## Standard Onboarding Trigger

Run this workflow when the user says something like:

- "项目经理 Agent，接入新安装的 Skills"
- "扫描并分配新 Skills"
- "把这些 Skills 加入当前 Agent 体系"
- "更新 Skill Registry"

The project-manager agent owns this workflow.

## Discovery Targets

Look for skills in these categories:

- Requirements engineering.
- Product planning and prototyping.
- Architecture design and ADRs.
- TDD, implementation planning, and code review.
- Systematic debugging and testing.
- Security review.
- Release, Docker, and DevOps.
- Documentation export and delivery packaging.
- Cursor Rules, Hooks, SDK, Automation, and Canvas.

## Evaluation Checklist

For each candidate skill, record:

- Name and location.
- What it does.
- When to use it.
- Which role should use it.
- Whether it conflicts with existing rules.
- Whether it should be required, recommended, or optional.

## Standard Onboarding Workflow

1. Discover candidate skills:
   - project skills in `.cursor/skills/`
   - user agent skills in `~/.agents/skills/` (use `find-skill` to search)
   - built-in Cursor skills
   - installed plugin skills
   - user-provided skill paths or names
2. Ignore duplicates already listed in `docs/06-cursor-mvp/skill-registry.md` unless metadata changed.
3. Read candidate skill metadata before assigning it.
4. Evaluate role fit, trigger terms, priority, and possible conflicts.
5. Update the registry with accepted skills.
6. Add the skill to a role skill's `Complementary Skills` only when it should be surfaced during that role's normal workflow.
7. If a skill requires a new mandatory gate, propose or update the relevant rule.
8. Summarize accepted, skipped, conflicting, and needs-review skills.

## Assignment Rules

- Project-manager agent gets orchestration, planning, verification, and review skills.
- Product group gets requirements, PRD, roadmap, prototype, Notion, and Figma skills.
- Architecture group gets technical selection, architecture diagrams, ADR, security, and Canvas skills.
- Engineering group gets TDD, subagent-driven development, debugging, review, and verification skills.
- Testing agent gets systematic debugging, test generation, security review, and verification skills.
- Delivery group gets documentation, export, Notion, and release-note skills.

## Registry Update

Update `docs/06-cursor-mvp/skill-registry.md` whenever a skill is added, removed, or reassigned.

## Complementary Skills

- `find-skill` (user agent skill) — search `~/.agents/skills/` and GitHub before manual curation

## Safety Rules

- Do not assign a skill to all roles unless it is truly universal.
- Do not create hard rules for optional helper skills.
- Do not register skills that are unavailable in the current environment.
- Do not copy full external skill contents into project skills; reference by name and purpose.

## Output Format

```markdown
| Skill | Source | Role | Usage | Priority | Notes |
|---|---|---|---|---|---|
```
