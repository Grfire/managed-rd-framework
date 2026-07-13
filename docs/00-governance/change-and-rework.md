# 变更、Bug 与返工流程

## 适用场景

- 测试或生产发现 **Bug**
- 用户提出 **需求变更** 或范围调整
- 设计/实现与预期不符，需 **重新评估** 并返工

## 原则

1. 所有 Bug 与变更必须可追踪（编号、来源、严重性）。
2. 修复前做 **影响评估**，再决定返工范围与需重过的评审门禁。
3. 未重新评估不得直接改代码或跳过门禁。

## Bug 严重性

| 级别 | 说明 | Release 阻塞 |
|---|---|---|
| S0 | 数据丢失、安全漏洞、核心不可用 | 是 |
| S1 | 核心功能错误、无 workaround | 是 |
| S2 | 功能缺陷、有 workaround | 否（需记录） |
| S3 | 体验、文案、次要问题 | 否 |

## 流程

```text
发现 Bug / 变更请求
  → 登记 docs/04-engineering/bug-report.md（或 change-request 条目）
  → PM 启动 change-impact-rework（影响评估）
  → 判定返工类型（见下表）
  → 更新 state.json（tasks 标记 rework，artifacts 必要时 deprecated）
  → 分派修复 / 设计更新
  → 重跑对应门禁（G5 局部 / G6 / G7 等）
  → 回归测试 → 关闭 Bug
```

## 返工类型与门禁

| 类型 | 典型触发 | 涉及 Agent | 需重过的门禁 |
|---|---|---|---|
| **R1 热修复** | S0/S1，实现与已批准设计一致 | 研发、测试 | G6（局部）、G7 |
| **R2 设计增量** | API/DB/模块边界变化 | 架构/研发 | G5 或 G4 局部、G6、G7 |
| **R3 需求变更** | PRD 范围变化 | 产品、架构、研发 | G2 起 cascade 或 PM 裁剪范围 |
| **R4 架构级变更** | 中间件/拓扑变更 | 架构师 | G3/G4、G5、G6、G7 |

## 影响评估输出

PM 或指定 Agent 产出 `docs/04-engineering/change-impact-assessment.md`（或在 bug-report 中扩展）：

- 变更/Bug ID
- 根因假设
- 受影响产物列表（REQ/PRD/API/代码路径）
- 返工类型 R1–R4
- 需重过的门禁
- 任务重开列表（task_id）
- 是否需用户确认（needs_user）

## 状态机

- Bug：`open → assigned → fixed → verified → closed`（见 `state-machine.md`）
- Task：`done → rework → ready`（返工任务）
- Artifact：必要时 `approved → deprecated`，新版本 `draft → …`

## 会话中怎么用（Cursor）

用户对项目经理说：

```text
发现 Bug：[描述]，严重性 S1。
请做影响评估，安排修复和回归，并告诉我需要重过哪些门禁。
```

或：

```text
需求变更：[描述]。
请评估影响范围，更新 PRD/设计并安排返工。
```

PM 使用 `change-impact-rework` skill，更新 `state.json`，分派子 Agent，**不要求用户跑 CLI**。

模板：`docs/templates/engineering/change-impact-assessment-template.md`

## 禁止事项

- S0/S1 未关闭时 Release（见 review-gates G7/G8）。
- 跳过影响评估直接改代码。
- 返工后不跑回归测试即标记 done。
