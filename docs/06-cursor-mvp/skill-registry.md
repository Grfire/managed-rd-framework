# Skill Registry

This registry maps managed R&D roles to project skills and already available external skills. Update it whenever skills are added, removed, or reassigned.

## Project Skills

| Skill | Role | Priority | Use When |
|---|---|---|---|
| `managed-rd-orchestrator` | Project manager | Required | Session-first planning, delegation, supervision, replanning, phase reports; SOP chain + model tiers + ReAct gates; see `production-sop-chain.md` |
| `wwh-governance` | All roles | Required | Defining or reviewing any task or artifact |
| `agent-dispatch-protocol` | Project manager, group leads | Required | Dispatching or receiving subagent work; task-response-v2 + react_evidence |
| `requirements-analysis` | Requirements analyst | Required | Turning raw user needs into requirements |
| `product-planning` | Product planner | Required | Creating PRD, roadmap, milestones, priorities |
| `prototype-design` | Prototype designer | Required | Creating prototype specs and user flows |
| `tech-selection-review` | Architect | Required | Application stack (frontend, backend, DB) |
| `middleware-infrastructure-review` | Architect | Required | Middleware, messaging, cache, gateway, observability, topology |
| `architecture-design` | Architect | Required | Module architecture, diagrams, development plan, Gantt |
| `change-impact-rework` | Project manager | Required | Bug/change impact assessment and rework planning |
| `detailed-design-workshop` | Architecture and engineering group | Required | Aligning frontend, backend, devops, test before coding |
| `engineering-execution` | Engineering group | Required | Implementing from approved detailed design |
| `test-self-challenge` | Test agent | Required | Reverse challenge, dual-layer tests, G7 product-test-evidence + verification JSON |
| `release-packaging` | DevOps/release agent | Required | Preparing Docker, compose, release, rollback |
| `delivery-packaging` | Delivery group | Required | Preparing delivery materials and export outlines |
| `skill-discovery-curation` | Project manager | Recommended | Finding, evaluating, and assigning more skills |

## SOP and Evidence Docs

| Document | Purpose |
|---|---|
| `docs/06-cursor-mvp/production-sop-chain.md` | Full lifecycle chain SOP with model tiers and react artifacts |
| `docs/06-cursor-mvp/model-tier-policy.md` | S/M/L model assignment by role and gate |
| `docs/00-governance/react-evidence-protocol.md` | ReAct evidence schema and gate rules |
| `docs/templates/engineering/react-evidence-template.md` | JSON and product-test evidence templates |
| `docs/templates/engineering/gate-evidence-matrix-template.md` | PM gate review matrix |

## Available External Skills

| Skill | Source | Suggested Role | Priority | Notes |
|---|---|---|---|---|
| `superpowers:brainstorming` | Superpowers | Project manager, product | Required for new specs | Use before creative design work |
| `superpowers:writing-plans` | Superpowers | Project manager, architect | Required for implementation plans | Use after approved spec |
| `superpowers:subagent-driven-development` | Superpowers | Project manager, engineering | Recommended | Fresh subagent per task with review checkpoints |
| `superpowers:test-driven-development` | Superpowers | Engineering, testing | Recommended | Use for feature and bugfix implementation |
| `superpowers:systematic-debugging` | Superpowers | Engineering, testing | Recommended | Use for bugs, failing tests, unexpected behavior |
| `superpowers:requesting-code-review` | Superpowers | Engineering | Recommended | Use before merge or after major feature work |
| `superpowers:receiving-code-review` | Superpowers | Engineering | Recommended | Use before applying review feedback |
| `superpowers:verification-before-completion` | Superpowers | All roles | Required before completion claims | Evidence before success claims |
| `review-bugbot` | Cursor built-in | Engineering, project manager | Optional | Local code-change review |
| `review-security` | Cursor built-in | Architecture, testing | Optional | Security-focused local review |
| `sdk` | Cursor built-in | Project manager, platform | Required for SDK orchestrator | Cursor SDK integration guidance |
| `create-rule` | Cursor built-in | Project manager | Required when editing rules | Rule authoring workflow |
| `create-skill` | Cursor built-in | Project manager | Required when editing skills | Skill authoring workflow |
| `create-hook` | Cursor built-in | Project manager, platform | Required for hooks | Runtime audit and gate hooks |
| `canvas` | Cursor built-in | Product, architecture, reporting | Optional | Visual dashboards, diagrams, analysis artifacts |
| `figma-use` | Figma plugin | Prototype designer | Optional | Figma read/write actions |
| `figma-generate-design` | Figma plugin | Prototype designer | Optional | Generate app screens in Figma |
| `figma-generate-diagram` | Figma plugin | Architect | Optional | Generate architecture and flow diagrams |
| `notion:search` | Notion plugin | Product, delivery | Optional | Find requirements or project docs |
| `notion:research-documentation` | Notion plugin | Product, delivery | Optional | Synthesize workspace research |
| `notion:spec-to-implementation` | Notion plugin | Project manager | Optional | Convert specs into tasks |

## User Agent Skills (`~/.agents/skills`)

Skills installed in the user agent skills directory. Path prefix: `/Users/guorui/.agents/skills/`.

| Skill | Source | Suggested Role | Priority | Notes |
|---|---|---|---|---|
| `prd` | User agent skills | Product planner | Recommended | Deep PRD workflow with discovery interview; use alongside `product-planning` for G2 PRD artifacts |
| `architecture-designer` | User agent skills | Architect | Recommended | System design, patterns, ADRs, scalability; complements `architecture-design` |
| `arch-database` | User agent skills | Architect | Recommended | DB type selection, schema, indexing, replication, sharding; use at G3 tech selection and G4 architecture |
| `arch-api` | User agent skills | Architect | Recommended | REST, versioning, OpenAPI, auth, gateway patterns; use at G4 architecture and detailed design |
| `arch-view` | User agent skills | Architect | Recommended | Cross-repo service maps, dependency graphs, Mermaid views; **single-project mode**: read `diagram-index.md` component registry per `arch-view-managed-rd-adaptation.md` |
| `architect-review` | User agent skills | Architect, project manager | Recommended | Proactive architecture review at G3/G4 and major design changes; clean architecture, microservices, DDD |
| `code-review` | User agent skills | Engineering group | Recommended | PR review checklists and feedback patterns; use with `superpowers:requesting-code-review` before merge |
| `find-skill` | User agent skills | Project manager | Recommended | Search local folders and GitHub for skills before building; complements `skill-discovery-curation` |
| `frontend-design` | User agent skills | Frontend agent | Recommended | Distinctive UI aesthetics, typography, motion, and design tokens; use when implementing pages, components, or restyling web UI |

### Role Assignment Summary

| Managed R&D Role | User Agent Skills |
|---|---|
| Product planner | `prd` |
| Architect | `architecture-designer`, `arch-database`, `arch-api`, `arch-view`, `architect-review` |
| Frontend agent | `frontend-design` |
| Engineering group | `code-review` |
| Project manager | `find-skill`, `architect-review` (gate reviews) |

## Adding a Skill

The project-manager agent owns skill onboarding. When new skills are installed, call the project-manager agent with one of these prompts:

```text
项目经理 Agent，扫描并接入新安装的 Skills。
```

```text
项目经理 Agent，把这些 Skills 加入当前托管研发 Agent 体系：<skill names or paths>
```

The project-manager agent must then:

1. Use `skill-discovery-curation`.
2. Discover candidate skills from available project, user, built-in, and plugin locations.
3. Check each skill's purpose, triggers, role fit, conflicts, and priority.
4. Add accepted skills to this registry.
5. Reference accepted skills from relevant role skills only when they improve normal execution.
6. Keep project rules unchanged unless the skill introduces a new hard constraint.
7. Report accepted, skipped, conflicting, and needs-review skills.

## Priority Definitions

- **Required**: must be used for that role or lifecycle stage.
- **Recommended**: should be used when the trigger matches.
- **Optional**: useful helper, but not part of the default workflow.
