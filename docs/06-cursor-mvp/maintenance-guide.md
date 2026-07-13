# Cursor MVP Maintenance Guide

## Source of Truth

- Business process and templates live in `docs/`.
- Persistent enforcement lives in `.cursor/rules/`.
- Reusable role workflows live in `.cursor/skills/`.
- Runtime supervision will live in hooks and SDK orchestration during later D-stage work.

## Change Order

When changing the managed R&D system:

1. Update the relevant source document in `docs/`.
2. Update project skills if the role workflow changed.
3. Update rules only if a hard constraint changed.
4. Update the skill registry if skill ownership or priority changed.
5. Run a placeholder scan for incomplete notes.

## Rule Maintenance

- Keep each rule focused on one concern.
- Prefer references to `docs/` over duplicating long templates.
- Use `alwaysApply: true` only for universal governance.
- Use file globs for phase-specific workflows.

## Skill Maintenance

- Keep each `SKILL.md` under 500 lines.
- Put role instructions in the skill and detailed templates in `docs/`.
- Include trigger scenarios in the description.
- List complementary skills instead of copying their content.
- Add new role skills only when the workflow is distinct.

## Skill Onboarding

The project-manager agent owns new skill onboarding. When new skills are installed, ask it to scan and attach them to the managed R&D agent system.

Recommended prompts:

```text
项目经理 Agent，扫描并接入新安装的 Skills。
```

```text
项目经理 Agent，把这些 Skills 加入当前托管研发 Agent 体系：<skill names or paths>
```

The project-manager agent must use `.cursor/skills/skill-discovery-curation/SKILL.md`, update `docs/06-cursor-mvp/skill-registry.md`, and only edit role skills or rules when the new skill changes normal workflow or hard constraints.

## Compatibility

- Avoid storing secrets in docs, rules, skills, hooks, or state files.
- Use stable artifact paths where possible.
- Record decisions in docs before encoding them into automation.

## Hook Maintenance

- Project hooks live in `.cursor/hooks.json` and `.cursor/hooks/`.
- Hook behavior is documented in `docs/06-cursor-mvp/cursor-hooks-design.md`.
- Hook scripts should fail open for audit-only behavior and fail closed only for high-risk gates.
- Hook logs are JSONL files under `.managed-rd/logs/`.
- Keep hooks deterministic. Prefer command hooks for safety gates and avoid hidden network calls.
- After editing hooks, verify Node.js is available and run each script with sample JSON.

## SDK Orchestrator Maintenance

- TypeScript source lives in `src/managed-rd/`.
- Runtime state lives in `.managed-rd/state.json`.
- Runtime logs and generated run payloads live in `.managed-rd/logs/` and `.managed-rd/runs/`.
- Use dry-run first: `npm run rd:run`.
- Use real SDK dispatch only with explicit intent: `npm run rd:run -- --execute`.
- Real dispatch requires `CURSOR_API_KEY`.
- Regenerate dashboard after state changes: `npm run rd:dashboard`.
- Dashboard design: `docs/06-cursor-mvp/dashboard-design.md`.
- After editing Orchestrator code, run:

```bash
npm run typecheck
npm run build
npm run rd:status
```

## Verification Checklist

- `docs/06-cursor-mvp/skill-registry.md` matches `.cursor/skills/`.
- `docs/06-cursor-mvp/production-sop-chain.md` and `docs/00-governance/react-evidence-protocol.md` align with skills and SDK.
- `.managed-rd/orchestrator.config.json` includes `modelTiers` when using tiered dispatch.
- `.cursor/rules/` contains only `.mdc` files with frontmatter.
- Each project skill has `SKILL.md` with `name` and `description`.
- `.cursor/hooks.json` points to existing hook scripts.
- Hook scripts parse stdin JSON and return only fields supported by their event.
- `npm run typecheck` passes for `src/managed-rd/`.
- `npm run rd:run` can execute a dry-run without SDK credentials.
- No placeholder markers such as `TBD`, `TODO`, `待补充`, or `待定`.
