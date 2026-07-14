# 模型分级策略

## 目标

托管研发链条中，不同角色使用不同强度的模型，在质量与成本之间取得平衡。Orchestrator 按任务 `modelTier` 或角色默认映射选择 SDK 模型。

## 三级定义

| Tier | 名称 | 适用场景 |
|---|---|---|
| **S** | Strong | 多文档推理、门禁裁决、架构取舍、测试质疑、复杂 Bug 根因 |
| **M** | Medium | PRD/详设、核心研发、Release 打包 |
| **L** | Light | 模板化文档、简单 CRUD、交付目录整理 |

## 角色默认映射

| Owner | Default Tier | 说明 |
|---|---|---|
| `project-manager` | S | 门禁 G1–G8 |
| `requirements-analyst` | L | 初稿；G1 前 PM 用 M/S 复核 |
| `product-planner` | M | PRD、路线图 |
| `prototype-designer` | M | 原型说明 |
| `architect` | S | 技术选型、架构设计 |
| `frontend` | M | 常规模块；复杂交互可用 S |
| `backend` | M | 常规模块；核心算法/渲染管线用 S |
| `devops` | M | Docker、compose |
| `testing` | S | 双层测试 + 产品验收 |
| `delivery` | L | 材料汇总 |

任务级 `modelTier` 覆盖角色默认。

## 门禁默认映射

| Gate | Tier |
|---|---|
| G1–G8 | S |
| 增量门禁 G*_M* | S |

## 配置

项目 `.managed-rd/orchestrator.config.json`：

```json
{
  "model": "composer-2.5",
  "modelTiers": {
    "S": "claude-opus-4-8-thinking-high",
    "M": "composer-2.5",
    "L": "composer-2.5-fast"
  },
  "sessionTaskModels": {
    "S": "claude-opus-4-8-thinking-high",
    "M": "gemini-3.1-pro",
    "L": "composer-2.5-fast"
  },
  "sessionTaskAlternates": {
    "S": ["gpt-5.6-sol-medium"],
    "M": ["cursor-grok-4.5-high-fast"],
    "L": []
  },
  "defaultTierByOwner": {
    "project-manager": "S",
    "requirements-analyst": "L",
    "product-planner": "M",
    "prototype-designer": "M",
    "architect": "S",
    "frontend": "M",
    "backend": "M",
    "devops": "M",
    "testing": "S",
    "delivery": "L"
  },
  "gateModelTier": {
    "G1": "S",
    "G2": "S",
    "G3": "S",
    "G4": "S",
    "G5": "S",
    "G6": "S",
    "G7": "S",
    "G8": "S"
  },
  "requireReactEvidence": true
}
```

`model` 为 SDK 回退：未配置 `modelTiers` 时所有 SDK 任务使用该模型。  
`sessionTaskModels` 为会话 Task 换模映射（与 SDK slug 可不同）。

## SDK 行为

- `resolveTaskModelTier(task, config)` → tier
- `resolveModelId(config, tier)` → 实际 model id
- `dispatchPromptWithSdk` / `dispatchTaskWithSdk` 使用解析后的 model
- Run 日志记录 `modelTier` 与 `modelId`

## 会话模式（Cursor Task — 强制换模）

会话主控路径下，**仅在 prompt 写 `model_tier` 不会换模型**。PM 必须：

1. 按角色/任务解析 tier（`defaultTierByOwner` 或任务级覆盖）
2. 用 `sessionTaskModels`（主选）+ `sessionTaskAlternates`（备选）把 **S/M/L → Cursor Task 允许的 model slug**
3. 调用 Cursor **Task** 工具时传入 `model: "<slug>"`（默认用主选；主选不可用时用备选）
4. 在 Task prompt 中同时写明 `model_tier` 与 `model_id`（审计用）

### 默认 sessionTaskModels

须为 Cursor Task 当前允许的 slug（不在允许列表中的 slug 不得传入）。

| Tier | Primary | Alternate | 说明 |
|---|---|---|---|
| **S** | `claude-opus-4-8-thinking-high` | `gpt-5.6-sol-medium` | 门禁、架构、测试质疑（ops4.8 / gpt5.6） |
| **M** | `gemini-3.1-pro` | `cursor-grok-4.5-high-fast` | PRD、详设、常规研发/Release |
| **L** | `composer-2.5-fast` | — | 需求初稿、交付整理（composer2.5） |

配置字段（与 SDK `modelTiers` 分开）：

```json
{
  "sessionTaskModels": {
    "S": "claude-opus-4-8-thinking-high",
    "M": "gemini-3.1-pro",
    "L": "composer-2.5-fast"
  },
  "sessionTaskAlternates": {
    "S": ["gpt-5.6-sol-medium"],
    "M": ["cursor-grok-4.5-high-fast"],
    "L": []
  }
}
```

> 备注：用户口语 `gpt4.6` 对应 Task 允许列表中的 `gpt-5.6-sol-medium`；`composer2.5` 对应 `composer-2.5-fast`。
### 会话分派硬约束

| 规则 | 要求 |
|---|---|
| 角色任务 | 分派给其他 owner 的生命周期任务 **必须** 用 Task + `model` |
| 同会话切换 skill | **禁止**作为分级换模手段；仅可用于同模型下的微调/补写 |
| 门禁 G1–G8 | tier=S；用 Task 做门禁评审时 `model` 必须为 S 映射 slug |
| slug 校验 | 若用户点名的模型不在 Task 允许列表，不得擅自替换；告知不可用并列出可用 slug |
| 审计 | Task prompt 含 `model_tier` + `model_id`；完成后在 PM 报告中记录实际使用的 slug |

### Task 调用示例

```text
Task(
  description: "REQ analysis",
  model: "composer-2.5-fast",   // L ← requirements-analyst
  prompt: """
  ...
  model_tier: L
  model_id: composer-2.5-fast
  react_artifact: docs/02-product/req-coverage-matrix.md
  ...
  """
)
```

## 维护

- 变更模型 slug 时先更新本文件与项目 `orchestrator.config.json`（同时检查 `modelTiers` 与 `sessionTaskModels`）
- Task 允许列表变更时，同步校正 `sessionTaskModels`，避免分派失败
- 新增角色时同步 `defaultTierByOwner` 与 `skill-registry.md`
