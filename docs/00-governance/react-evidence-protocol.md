# ReAct 证据协议

## 定义

**ReAct** = **Reason → Act → Observe** 证据循环（非 UI）。

子 Agent 或门禁评审不得仅凭聊天声称「完成」或「通过」。必须在约定路径产出可机器读取的证据产物，供项目经理 Agent、SDK 门禁或 Hooks 校验。

## 铁律

```
NO COMPLETION OR GATE PASS WITHOUT FRESH REACT EVIDENCE
```

## 三阶段

| 阶段 | 含义 | 示例 |
|---|---|---|
| **Observe** | 读取上游 approved 产物、PRD、设计、用例计划 | `docs/02-product/prd.md` |
| **Act** | 执行验证命令或浏览器操作，记录 exit code 与摘要 | `pytest -q` → 0 failures |
| **Reason** | 对照追踪矩阵给出 verdict、缺口、阻塞项 | P0 REQ 全覆盖 → `pass` |

## 证据产物类型

| 类型 | 路径模式 | 用途 |
|---|---|---|
| 任务证据 JSON | `docs/**/**-verification-evidence.json` | 工程/测试任务完成 |
| 产品验收 MD | `docs/04-engineering/product-test-evidence*.md` | G7 浏览器产品测试 |
| 追踪矩阵 MD | `docs/**/*-traceability-matrix.md` | G1/G2 需求与功能映射 |
| 门禁记录 MD | `docs/**/g*-review-record.md` | G1–G8 裁决 |

## JSON 证据 Schema（task-response-v2）

```json
{
  "task_id": "TASK-ENG-001",
  "schema": "task-response-v2",
  "status": "ready_for_review",
  "summary": "one-line outcome",
  "artifacts": ["path/to/output"],
  "react_evidence": {
    "observe": ["docs/02-product/prd.md"],
    "act": [
      {
        "command": "pytest src/backend/tests -q",
        "exit_code": 0,
        "summary": "100 passed"
      }
    ],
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
  "next_recommendations": []
}
```

### 必填字段

- `react_evidence.observe`：非空数组
- `react_evidence.act`：至少一条（门禁任务）或设计文档规定的命令
- `react_evidence.act[].exit_code`：整数；`0` 表示通过
- `react_evidence.reason.verdict`：`pass` | `fail` | `partial`

### 放行规则

- `reason.verdict === "pass"` 且所有 `act[].exit_code === 0` → 可标 `ready_for_review`
- `reason.verdict === "fail"` 或任一 `exit_code !== 0` → 不得进入下游门禁
- `traceability.requirements_missing` 非空 → G1/G2/G7 不得 `approved`

## 产品测试证据（product-test-v1）

G7 必须产出 **JSON** 产品验收证据（推荐路径：`docs/04-engineering/product-test-evidence.json` 或 `product-test-evidence-{milestone}.json`）。校验实现：`src/managed-rd/evidence-schema.ts`。

```json
{
  "schema": "product-test-v1",
  "gate_id": "G7",
  "verdict": "ready_for_release",
  "cases": [
    { "id": "PTC-001", "priority": "P0", "verdict": "pass", "req_id": "REQ-001" }
  ],
  "reason": { "p0_passed": 3, "p0_total": 3, "s0_s1_open": 0 }
}
```

- 每条 PTC-* 用例有 `pass` | `fail` | `deferred`
- P0 用例不得 `fail` 或未定
- `verdict` 必须为 `ready_for_release`
- 遗留 Markdown 证据仅在无 JSON 同伴时作 fallback（将逐步废弃）

## 角色责任

| 角色 | 证据责任 |
|---|---|
| 执行 Agent | 写 `reactArtifact` 指向的 JSON/MD |
| 项目经理 | 门禁前校验证据；缺证据则 `rejected` |
| SDK `gates.ts` | 结构门禁 + 证据门禁 |
| Hooks | `subagentStop` 缺 `react_evidence` 时提醒返工 |

## 相关文档

- 链条 SOP：`docs/06-cursor-mvp/production-sop-chain.md`
- 模型分级：`docs/06-cursor-mvp/model-tier-policy.md`
- 任务响应：`docs/01-agents/agent-communication-protocol.md`
- 模板：`docs/templates/engineering/react-evidence-template.md`
