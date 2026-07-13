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
    "S": "claude-sonnet-5-thinking-high",
    "M": "composer-2.5",
    "L": "composer-2.5-fast"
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

`model` 为回退：未配置 `modelTiers` 时所有任务使用该模型。

## SDK 行为

- `resolveTaskModelTier(task, config)` → tier
- `resolveModelId(config, tier)` → 实际 model id
- `dispatchPromptWithSdk` / `dispatchTaskWithSdk` 使用解析后的 model
- Run 日志记录 `modelTier` 与 `modelId`

## 会话模式

项目经理在分派子 Agent 时，prompt 中应写明：

```text
model_tier: S
react_artifact: docs/04-engineering/m24-verification-evidence.json
```

## 维护

- 变更模型 slug 时先更新本文件与项目 `orchestrator.config.json`
- 新增角色时同步 `defaultTierByOwner` 与 `skill-registry.md`
