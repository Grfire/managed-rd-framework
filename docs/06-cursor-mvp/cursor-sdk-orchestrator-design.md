# Cursor SDK Orchestrator 设计

## 目标

在 D 阶段使用 Cursor SDK 将项目经理 Agent 程序化为可监管的 Orchestrator。

## 推荐模式

使用 `Agent.create(...)` + `agent.send(...)`，因为它支持多轮会话、流式观察、取消和后续调整。

## 已实现 MVP

G-D3 已实现 TypeScript CLI：

```text
src/managed-rd/
  orchestrator.ts
  prompts.ts
  state.ts
  types.ts
```

可用命令：

```bash
npm run rd:init -- --project-name "Managed R&D Project"
npm run rd:status
npm run rd:add-task -- --file .managed-rd/examples/requirements-task.json
npm run rd:run
npm run rd:run -- --execute
npm run rd:dashboard
```

- `rd:init`：创建 `.managed-rd/state.json` 与默认配置。
- `rd:status`：输出项目、任务、产物、风险、运行状态摘要。
- `rd:add-task`：从 JSON 文件把任务加入状态机。
- `rd:run`：默认 dry-run，只选择 ready 任务并生成 prompt 到 `.managed-rd/runs/`。
- `rd:run -- --execute`：使用 Cursor SDK 真实分派任务，需要 `CURSOR_API_KEY`。
- `rd:dashboard`：生成 HTML 状态看板到 `.managed-rd/dashboard/index.html`。
- `rd:intake -- --brief "..."`：接收用户 brief，写入原始需求并生成全生命周期任务 DAG。
- `rd:pipeline -- --execute`：G-D5 流水线循环（执行任务 → 自动门禁 → 推进阶段），直到 completed 或 blocked。

## G-D5 流水线（已实现 MVP）

```bash
npm run rd:intake -- --brief "我要做一个在线笔记应用，支持 Markdown 和团队协作"
npm run rd:pipeline              # dry-run：预览每轮将执行的任务
npm run rd:pipeline -- --execute # 真实 SDK 分派 + 自动门禁
```

模块：

```text
src/managed-rd/
  intake.ts          # brief → raw-requirements + task DAG
  task-blueprint.ts  # 全生命周期任务模板（requirements → delivery）
  pipeline.ts        # 循环：run → gate → advance
  gates.ts           # G1–G8 自动评审（结构 + ReAct 证据 + SDK PM 评审）
  evidence.ts        # ReAct 证据门禁校验
  model-tier.ts      # S/M/L 模型分级解析
  sdk.ts             # 共享 Cursor SDK 分派（按 tier 选模型）
```

流水线行为：

- `intake` 生成 **20** 个阶段任务，首个 `TASK-REQ-001` 为 ready。Gate 定义见 `docs/00-governance/gate-registry.md`。
- `pipeline` 每轮最多执行 `maxConcurrentTasks` 个 ready 任务。
- 当前阶段全部任务 `ready_for_review` 后自动跑门禁。
- 门禁 `approved` / `approved_with_changes` → 任务 done、推进 phase、解锁下游。
- 门禁 `needs_user` / `rejected` → pipeline `blocked`，等待用户或 PM 介入。

## Orchestrator 职责

- 读取项目状态。
- 根据状态决定下一批可执行任务。
- 并发启动产品、架构、研发、交付相关 Agent。
- 监听 run 状态和输出。
- 失败时区分启动失败与运行失败。
- 更新任务状态并触发评审门禁。

## 状态存储

MVP 可使用 JSON 文件，后续可迁移到 SQLite 或数据库。

```text
.managed-rd/
  orchestrator.config.json
  state.json
  examples/
  runs/
  logs/
```

运行数据约定：

- `.managed-rd/state.json`：项目当前状态。
- `.managed-rd/orchestrator.config.json`：模型分级（`modelTiers`）、角色默认 tier、门禁 tier、`requireReactEvidence`、并发数、路径配置。
- `.managed-rd/examples/`：任务输入示例。
- `.managed-rd/runs/`：dry-run 或 SDK run 的 prompt/result 记录。
- `.managed-rd/logs/`：Hooks 运行时审计日志。

## 核心循环

```text
load_state
  -> select_ready_tasks
  -> dispatch_agents
  -> stream_and_wait
  -> collect_results
  -> run_review_gates
  -> update_state
  -> repeat_until_done
```

## 监管策略

- 每个 run 必须记录 `agentId` 和 `runId`。
- 每个任务必须有重试上限。
- 失败任务不得静默进入下一阶段。
- 阻塞任务必须回到项目经理 Agent 或用户确认。
- dry-run 不调用 Cursor SDK，但仍记录任务 prompt，便于审查。
- execute 模式区分缺失 API Key、SDK 启动失败和 run 失败。
- execute 成功后任务进入 `ready_for_review`，由项目经理执行对应评审门禁。

## 任务输入格式

任务 JSON 必须包含：

```json
{
  "title": "",
  "phase": "requirements",
  "owner": "requirements-analyst",
  "wwh": {
    "what": "",
    "where": "",
    "how": ""
  }
}
```

推荐同时包含：

- `id`
- `priority`
- `dependencies`
- `inputs`
- `outputs`
- `acceptanceCriteria`
- `constraints`
- `retryLimit`

## 未来扩展

- Web 看板显示 Agent 状态。
- 自动生成 PR。
- 自动执行测试和 Release。
- 接入 Canvas 显示甘特图、架构图和任务状态。
