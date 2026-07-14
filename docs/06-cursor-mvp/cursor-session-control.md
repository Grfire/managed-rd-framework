# Cursor 会话控制（主控方式）

## 原则

**用户通过 Cursor 客户端与项目经理 Agent 对话来控制全流程**，不要求用户手动运行 CLI。

- **主控**：Cursor 会话 + 项目经理 Agent + `managed-rd-orchestrator` skill
- **链条 SOP**：`docs/06-cursor-mvp/production-sop-chain.md`（模型分级 + ReAct 证据）
- **执行**：PM 在会话中分派子角色（同会话切换 skill，或启动子 Agent），直接读写项目文件与 `state.json`
- **CLI（`npm run rd:*`）**：可选自动化后端，仅供 PM Agent 在必要时后台调用；**不得**作为给用户的默认操作指引

## 用户怎么说

### 启动新项目（一次说完需求）

```text
你是托管研发项目经理 Agent，使用 managed-rd-orchestrator skill。

新建项目「团队 Wiki」，需求如下：
- Markdown 编辑与全文搜索
- 工作区与页面层级
- 角色：admin / editor / viewer
- MVP 3 个月，TypeScript + PostgreSQL

请完成：项目初始化 → 需求分析 → 全流程推进到交付。
除非必须我决策（needs_user），否则不要打断我。
```

### 继续已有项目

```text
你是托管研发项目经理 Agent。
当前项目：projects/demo-crm/
请读取 .managed-rd/state.json，汇报进度并继续下一阶段。
```

### 切换项目

```text
项目经理，列出所有项目，切换到 team-wiki，继续产品阶段。
```

## PM Agent 会话内职责

1. **读状态**：`projects/<slug>/.managed-rd/state.json`（或当前工作区项目根）
2. **初始化项目**（用户说「新建项目」时）：
   - 创建 `projects/<slug>/` 目录结构
   - 复制 `docs/02-product` ~ `docs/05-delivery` 模板
   - 写入 `raw-requirements.md`、`.managed-rd/project.json`、任务图到 `state.json`
   - 更新框架根 `.managed-rd/projects-registry.json` 与 `active-project`
3. **分派任务**：按 WWH 使用 `agent-dispatch-protocol`，指定目标 skill（如 `requirements-analysis`）
4. **执行方式**（按优先级）：
   - **子 Agent + 换模（默认）**：用 Cursor **Task**，按 `model-tier-policy` 将 S/M/L 映射为 `sessionTaskModels` slug，并传入 Task 的 `model` 参数；prompt 同时含 `model_tier` 与 `model_id`
   - **同会话**：仅用于同模型下的微调/补写；**不得**用同会话切换 skill 代替分级换模
   - **后台 CLI**（可选）：仅当用户未禁止且需批量 SDK 分派时，PM 自行 `npm run rd:pipeline --execute`，不向用户推送命令
5. **评审门禁**：产物完成后 PM 执行 G1–G8，写入 `g*-review-record.md`，更新 `state.json`
6. **阶段推进**：门禁通过后更新 `project.phase`、任务状态、artifacts、decisions、risks
7. **汇报**：每次阶段结束输出「项目经理报告」（见 `docs/01-agents/project-manager.md`）

## 会话内全流程（PM 驱动）

```text
用户 brief
  → PM 初始化 projects/<slug>/ + state
  → PM 分派需求分析师 → requirements-analysis.md
  → PM 执行 G1
  → PM 分派产品组 → PRD / roadmap / prototype
  → PM 执行 G2
  → PM 分派架构组 → 技术选型 / 架构 / 计划
  → PM 执行 G3/G4
  → PM 组织详细设计 workshop → 各设计文档
  → PM 执行 G5
  → PM 分派研发组 → 前后端 / 运维实现
  → PM 执行 G6
  → PM 分派测试 → 测试报告
  → PM 执行 G7
  → PM 分派 Release → docker-compose / release note
  → PM 分派交付组 → 交付包
  → PM 执行 G8 → completed
```

## 多项目

| 场景 | PM 行为 |
|---|---|
| 新建 | 创建 `projects/<slug>/`，注册到 registry |
| 列表 | 读 `.managed-rd/projects-registry.json` 汇报 |
| 切换 | 更新 `active-project`，后续读写对应项目 `state.json` |
| 隔离 | 产物只写入当前项目的 `docs/`、`src/`，不污染框架根或其他项目 |

## 状态文件

PM 必须在阶段变化时更新：

```text
projects/<slug>/.managed-rd/state.json
  project.phase
  tasks[].status
  artifacts[]
  decisions[]
  risks[]
  pipeline.status（若使用自动化流水线）
```

## 何时打断用户

仅当：

- 业务歧义无法从 brief 推断
- 重大技术选型需拍板
- 评审门禁结论为 `needs_user`
- 任务 `blocked` 且超出重试上限

## 与 CLI 的关系

| 方式 | 角色 |
|---|---|
| **Cursor 会话** | 用户主控；PM 编排与分派 |
| **CLI / SDK** | 可选加速；PM 内部使用，非用户操作手册 |

用户说「不要用 CLI」时，PM **仅**使用会话 + skill + 文件编辑 + 子 Agent，不调用 `npm run rd:*`。

## 相关文档

- 项目经理手册：`docs/01-agents/project-manager.md`
- 多项目目录：`docs/06-cursor-mvp/multi-project-workspace.md`
- 通信协议：`docs/01-agents/agent-communication-protocol.md`
- 评审门禁：`docs/00-governance/review-gates.md`
