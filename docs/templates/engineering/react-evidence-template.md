# ReAct 证据模板

用于工程任务 JSON 证据与 G7 产品测试 Markdown 证据。协议：`docs/00-governance/react-evidence-protocol.md`。

---

## Task Verification Evidence (JSON)

保存路径示例：`docs/04-engineering/{feature}-verification-evidence.json`

```json
{
  "task_id": "TASK-XXX",
  "schema": "task-response-v2",
  "status": "ready_for_review",
  "summary": "",
  "artifacts": [],
  "react_evidence": {
    "observe": [],
    "act": [
      {
        "command": "",
        "exit_code": 0,
        "summary": ""
      }
    ],
    "reason": {
      "verdict": "pass",
      "gaps": [],
      "blockers": []
    },
    "traceability": {
      "requirements_covered": [],
      "requirements_missing": []
    }
  },
  "risks": [],
  "blockers": [],
  "next_recommendations": []
}
```

---

## Product Test Evidence (Markdown) — G7

保存路径示例：`docs/04-engineering/product-test-evidence-{milestone}.md`

```markdown
# Product Test Evidence — {gate_id}

| 字段 | 内容 |
|------|------|
| 项目 | {project_name} |
| 版本 | {VERSION} |
| 门禁 | G7 |
| 测试者 | testing-agent |
| Model tier | S |
| 输入 | `product-test-plan.md` |

## Observe

- PRD / 设计 under test:
- Product test plan section:

## Act — Commands

| Command | Exit | Summary |
|---|---|---|
| | 0 | |

## Act — Browser (PTC)

| PTC ID | REQ | 操作摘要 | 预期 | 实际 | Verdict |
|---|---|---|---|---|---|
| PTC-XXX-001 | REQ-XXX | | | | pass |

## Reason

### Coverage

- P0 cases: {passed}/{total}
- P1 cases: {passed}/{total}

### Release Blockers

- S0/S1 open: 0
- S2 deferred: (list or none)

### Verdict

`ready_for_release` | `blocked`

## Evidence Files

- Screenshots: (paths or n/a)
- Logs: `.managed-rd/logs/verification-evidence.jsonl`
```
