# 门禁证据矩阵模板

项目经理在执行 G1–G8 前填写。用于 ReAct **Reason** 阶段对照检查。

| 字段 | 内容 |
|------|------|
| Gate | G* |
| Phase | |
| Date | |
| Reviewer | project-manager |
| Model tier | S |

## Observe — 输入产物

| 路径 | 状态 | 备注 |
|---|---|---|
| | approved / draft | |

## Act — 自动/手动验证

| 检查项 | 命令或动作 | 结果 | 证据路径 |
|---|---|---|---|
| 结构门禁 | SDK `runStructuralGateReview` | pass/fail | |
| 任务证据 JSON | 解析 `react_evidence` | pass/fail | |
| 产品测试 (G7) | PTC 矩阵 | pass/fail | `product-test-evidence-*.md` |
| 追踪矩阵 (G1/G2) | `requirements_missing` 为空 | pass/fail | |

## Reason — 裁决

| 检查问题 | 结论 |
|---|---|
| 所有 phase 任务 `ready_for_review` 或 `done`？ | |
| 所有 outputs 有内容？ | |
| ReAct 证据 `verdict === pass`？ | |
| 所有 `act.exit_code === 0`？ | |
| P0 产品用例全 pass？(G7) | |
| S0/S1 Bug 清零？(G7) | |

## Verdict

`approved` | `approved_with_changes` | `rejected` | `needs_user`

## Conditions (if approved_with_changes)

-

## User Decisions (if needs_user)

-
