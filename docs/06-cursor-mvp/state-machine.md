# 托管研发状态机

## Project 状态

```text
initialized
  -> requirements
  -> product_design
  -> architecture
  -> detailed_design
  -> engineering
  -> testing
  -> release
  -> delivery
  -> completed
```

## Task 状态

```text
draft
  -> ready
  -> in_progress
  -> ready_for_review
  -> approved
  -> done
```

异常分支：

```text
in_progress -> blocked
ready_for_review -> rejected -> rework -> ready
in_progress -> failed -> ready
ready -> cancelled
```

## Artifact 状态

```text
draft -> ready_for_review -> approved
draft -> deprecated
ready_for_review -> rejected -> draft
```

## Bug 状态

```text
open -> assigned -> fixed -> verified -> closed
open -> deferred
fixed -> reopened
```

## 状态文件草案

```json
{
  "schemaVersion": 2,
  "project": {
    "name": "",
    "phase": "initialized",
    "version": "0.1.0"
  },
  "tasks": [],
  "artifacts": [],
  "runs": [],
  "risks": [],
  "decisions": [],
  "pipeline": {
    "status": "idle",
    "iterationCount": 0
  },
  "iterations": [],
  "gateStatus": {}
}
```

Gate definitions: `docs/00-governance/gate-registry.md`.

## 流转规则

- 未通过评审的 Artifact 不能作为下游输入。
- S0/S1 Bug 未关闭时不能 Release。
- 需求、功能、设计、测试、代码必须能通过编号追踪。
- 任务失败超过重试上限后必须进入 `blocked`。
- Bug 或变更请求须先走 `docs/00-governance/change-and-rework.md` 影响评估，再进入 `rework`。

## 变更与返工

```text
Bug/变更登记 → 影响评估(R1–R4) → 任务 rework → 修复 → 重跑门禁 → 回归 → 关闭
```

- 任务：`done → rework → ready → … → done`
- 产物：必要时 `approved → deprecated`，新版本重新评审
- 详见 `change-and-rework.md` 与 `change-impact-rework` skill
