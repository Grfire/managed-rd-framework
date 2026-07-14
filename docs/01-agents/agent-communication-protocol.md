# Agent 通信协议

本协议用于主 Agent 与子 Agent、组 Agent 与组内子 Agent 之间传递任务和结果。

## 任务请求（v2）

```json
{
  "task_id": "TASK-001",
  "from": "project-manager",
  "to": "product.requirements-analyst",
  "phase": "requirements",
  "model_tier": "L",
  "model_id": "composer-2.5-fast",
  "wwh": {
    "what": "整理用户原始需求",
    "where": "docs/02-product/requirements-analysis.md",
    "how": "使用 requirements-analysis-template.md"
  },
  "inputs": [
    "docs/02-product/raw-requirements.md"
  ],
  "outputs": [
    "docs/02-product/requirements-analysis.md"
  ],
  "react_artifact": "docs/02-product/req-coverage-matrix.md",
  "verification_commands": [],
  "acceptance_criteria": [
    "每条需求都有来源、解释、验收标准和状态"
  ],
  "constraints": [
    "不得自行删除用户需求，只能标记冲突或不清楚"
  ]
}
```

推荐字段：`model_tier`（S/M/L）、`model_id`（会话 Task 的具体 model slug）、`react_artifact`、`verification_commands`。  
会话分派时必须把 `model_id` 传给 Cursor Task 的 `model` 参数（见 `docs/06-cursor-mvp/model-tier-policy.md`）。链条定义见 `docs/06-cursor-mvp/production-sop-chain.md`。

## 任务响应（v2 — task-response-v2）

```json
{
  "task_id": "TASK-001",
  "schema": "task-response-v2",
  "status": "ready_for_review",
  "summary": "已完成需求整理",
  "artifacts": [
    "docs/02-product/requirements-analysis.md"
  ],
  "react_evidence": {
    "observe": ["docs/02-product/raw-requirements.md"],
    "act": [],
    "reason": {
      "verdict": "pass",
      "gaps": [],
      "blockers": []
    },
    "traceability": {
      "requirements_covered": ["REQ-001"],
      "requirements_missing": []
    }
  },
  "risks": [],
  "blockers": [],
  "next_recommendations": [
    "进入 PRD 编写"
  ]
}
```

`react_evidence` 协议见 `docs/00-governance/react-evidence-protocol.md`。工程/测试任务 `act` 不得为空；`reason.verdict` 为 `fail` 时不得标 `done`。

## 状态枚举

- `draft`：任务仍在定义。
- `ready`：可分派。
- `in_progress`：执行中。
- `blocked`：存在阻塞，需要项目经理处理。
- `ready_for_review`：等待评审。
- `rework`：评审退回。
- `done`：完成并通过验收。
- `cancelled`：取消。

## 监管规则

- 子 Agent 必须返回结构化结果。
- 发现阻塞时必须明确说明需要谁决策。
- 产物路径必须可追踪。
- 未通过评审的产物不得作为下游输入。
