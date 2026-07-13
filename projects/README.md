# Managed R&D Projects

Each subdirectory is an **isolated project workspace** produced by `npm run rd:new`.

## Create a project

From the framework repository root:

```bash
npm run rd:new -- --name "Team Wiki"
npm run rd:list
npm run rd:use -- --project team-wiki
npm run rd:intake -- --project team-wiki --brief "..."
npm run rd:pipeline -- --project team-wiki --execute
```

## Layout per project

```text
projects/<slug>/
  README.md
  docs/              # Product, architecture, engineering, delivery artifacts
  src/               # Application code (engineering phase)
  .managed-rd/       # State, pipeline, runs, dashboard, logs
```

## Cursor workspace

Open `projects/<slug>/` as the Cursor workspace to run commands without `--project`.
Shared framework rules/skills remain in the parent repo `.cursor/` when opened from framework root.

## Registry

Framework root `.managed-rd/projects-registry.json` lists all projects.
`.managed-rd/active-project` is the default slug for CLI commands.
