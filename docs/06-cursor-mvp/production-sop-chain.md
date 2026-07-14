# 托管研发生产链条 SOP

## 原则

1. **会话主控**：用户通过 Cursor 与项目经理 Agent 对话；CLI 为可选后端。
2. **链条执行**：每节点有固定 owner、skill、modelTier、outputs、reactArtifact、gate。
3. **ReAct 证据**：关键节点必须产出 Reason-Act-Observe 证据（非 UI）。见 `docs/00-governance/react-evidence-protocol.md`。
4. **模型分级**：见 `docs/06-cursor-mvp/model-tier-policy.md`。

## 链条总览

```text
Brief
  → [0] PM 初始化
  → [1] 需求分析 (L) → G1 (S)
  → [2] 产品+原型 (M) → G2 (S)
  → [3] 架构选型+设计 (S) → G3/G4 (S)
  → [4] 详设 Workshop (M) → G5 (S)
  → [5] 工程实现 (M/S) → G6 (S)
  → [6] 测试闭环 (S) → G7 (S) + 产品证据
  → [7] Release (M) → G8 (S)
  → [8] 交付 (L) → completed
```

括号内为默认 modelTier。

---

## 节点定义

每个节点包含：

| 字段 | 说明 |
|---|---|
| `task_id` | 状态机任务 ID |
| `owner` | 主责角色 |
| `skill` | 必用项目 skill |
| `model_tier` | S / M / L |
| `model_id` | 会话 Task 的具体 slug（由 `sessionTaskModels` 解析；SDK 用 `modelTiers`） |
| `inputs` | 上游 approved 产物 |
| `outputs` | 本节点产物路径 |
| `react_artifact` | 证据文件（可选/必填见表） |
| `verification_commands` | 建议执行的命令 |
| `gate` | 完成后触发的门禁 |

### 阶段 0：项目启动

| 字段 | 值 |
|---|---|
| owner | project-manager |
| skill | managed-rd-orchestrator |
| model_tier | M |
| outputs | `raw-requirements.md`, `state.json`, `project.json` |
| gate | — |

### 阶段 1：需求整理

| task_id | TASK-REQ-001 |
|---|---|
| owner | requirements-analyst |
| skill | requirements-analysis |
| model_tier | L |
| outputs | `docs/02-product/requirements-analysis.md` |
| react_artifact | `docs/02-product/req-coverage-matrix.md` (G1) |
| gate | **G1** |

**G1 ReAct**：Observe raw-requirements → Reason 逐条映射 REQ-*，标遗漏/冲突。

### 阶段 2：产品规划与原型

| task_id | TASK-PRD-001, TASK-ROADMAP-001, TASK-PROTO-001 |
|---|---|
| owner | product-planner, prototype-designer |
| skill | product-planning, prototype-design |
| model_tier | M |
| outputs | `prd.md`, `roadmap.md`, `prototype-spec.md` |
| react_artifact | `docs/02-product/prd-traceability-matrix.md` (G2) |
| gate | **G2** |

### 阶段 3：架构设计

| task_id | TASK-TECH-001 → TASK-MW-001 → TASK-INFRA-001 → TASK-ARCH-001 → TASK-PLAN-001 |
|---|---|
| owner | architect |
| skill | tech-selection-review, middleware-infrastructure-review, architecture-design |
| model_tier | S |
| outputs | `tech-selection.md`, `middleware-selection.md`, `infrastructure-topology.md`, `architecture-design.md`, `diagram-index.md`, `development-plan.md`, `gantt.md` |
| react_artifact | `docs/03-architecture/arch-decision-record.md` |
| gate | **G3**, **G4** |

### 阶段 4：详细设计

| task_id | TASK-DD-DB, TASK-DD-API, TASK-DD-FE, TASK-DD-BE, TASK-DD-TEST, TASK-DD-OPS |
|---|---|
| owner | frontend, backend, devops, testing (workshop) |
| skill | detailed-design-workshop |
| model_tier | M |
| outputs | `database-design.md`, `api-design.md`, `frontend-plan.md`, `backend-plan.md`, `devops-plan.md`, `release-plan.md`, `test-plan.md` |
| react_artifact | `docs/04-engineering/design-consistency-check.md` |
| gate | **G5** |

### 阶段 5：工程实现

| task_id | TASK-ENG-BE, TASK-ENG-FE |
|---|---|
| owner | frontend, backend |
| skill | engineering-execution |
| model_tier | M（核心模块 S） |
| outputs | `src/backend/README.md`, `src/frontend/README.md` |
| react_artifact | `docs/04-engineering/engineering-verification-evidence.json` |
| verification_commands | lint, test, build |
| gate | **G6** |

**G6 ReAct**：Act 跑测试/构建；Reason 对照 acceptance criteria。

### 阶段 6：测试闭环

| task_id | TASK-TEST-001 |
|---|---|
| owner | testing |
| skill | test-self-challenge |
| model_tier | S |
| outputs | `test-report.md`, `bug-report.md` |
| react_artifact | `docs/04-engineering/verification-evidence.json`, `docs/04-engineering/product-test-evidence.json` (**必填**) |
| verification_commands | pytest, demo_e2e, browser PTC-* |
| gate | **G7** |

**G7 双层**：代码级 + 浏览器产品测试；PTC 矩阵全填 verdict。

### 阶段 7：Release

| task_id | TASK-REL-001 |
|---|---|
| owner | devops |
| skill | release-packaging |
| model_tier | M |
| outputs | `docker-compose.yml`, `release-note.md` |
| react_artifact | `docs/04-engineering/release-verification-evidence.json` |
| gate | **G8** (release 部分) |

### 阶段 8：交付

| task_id | TASK-DEL-001 |
|---|---|
| owner | delivery |
| skill | delivery-packaging |
| model_tier | L |
| outputs | `delivery-checklist-filled.md`, `docx-export-outline-filled.md`, `pdf-export-outline-filled.md`, `excel-export-outline-filled.md` |
| react_artifact | `docs/05-delivery/delivery-traceability-check.md` |
| export_cli | `npm run rd:export-delivery` → `docs/05-delivery/exports/*.docx|pdf` + manifest |
| gate | **G8** (delivery 部分；校验 manifest + 导出文件哈希) |

---

## 增量迭代子链（M2.x）

每个增量重复：

```text
G2_Mx (产品增量, M)
  → G5_Mx (详设, M/S)
  → TASK-ENG-Mx (研发, M/S)
  → G6_Mx + verification-evidence.json
  → G7_Mx + product-test-evidence-{mx}.md
  → G8_Mx
```

在 `state.json` 为每轮单独登记 gate 与 task。

---

## PM 会话循环（SOP 执行）

1. 读 `state.json` → 下一个 `ready` 任务
2. 查本表 → 确定 owner、skill、model_tier、react_artifact
3. 将会话 `model_tier` 映射为 `sessionTaskModels` slug → 作为 Cursor Task 的 `model`（并在请求中写 `model_id`）
4. `agent-dispatch-protocol` 分派（含 model_tier + model_id + react_artifact）
4. 子 Agent 完成 → 检查 outputs + react_artifact
5. 任务 `ready_for_review` → 跑 gate（S 模型 + 证据矩阵模板）
6. 门禁通过 → `done`，推进 phase，解锁下游
7. 输出项目经理报告

## 任务响应 Schema

使用 **task-response-v2**。见 `docs/01-agents/agent-communication-protocol.md`。

## 自动化组件

| 组件 | 职责 |
|---|---|
| `task-blueprint.ts` | 种子任务含 modelTier / reactArtifact |
| `sdk.ts` | 按 tier 选模型 |
| `gates.ts` | 结构 + 证据门禁 + G8 交付导出校验 |
| Hooks | 启动校验 / 停止检查 react_evidence |
| `superpowers:verification-before-completion` | 执行 Act 前跑命令 |

## 相关文档

- `docs/00-governance/lifecycle.md`
- `docs/00-governance/review-gates.md`
- `docs/06-cursor-mvp/cursor-session-control.md`
- `docs/06-cursor-mvp/model-tier-policy.md`
- `docs/00-governance/react-evidence-protocol.md`
