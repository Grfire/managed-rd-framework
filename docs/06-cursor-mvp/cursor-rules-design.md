# Cursor Rules 设计

## 目标

将 C 阶段的托管研发规范转化为 Cursor 中持续生效的项目规则。

## 建议 Rules

| Rule | 作用 |
|---|---|
| `managed-rd-governance.mdc` | 约束主 Agent 按 WWH 拆解、分派、监管和汇总 |
| `agent-communication.mdc` | 约束所有子 Agent 使用通信协议返回结果 |
| `product-workflow.mdc` | 约束产品组产物和评审门禁 |
| `architecture-workflow.mdc` | 约束技术选型、架构设计和多轮评审 |
| `engineering-workflow.mdc` | 约束研发组先详细设计再编码 |
| `testing-quality.mdc` | 约束测试自我否定、缺陷分级和放行 |
| `delivery-workflow.mdc` | 约束交付材料整理和格式要求 |
| `cursor-mvp-evolution.mdc` | 约束 Rules、Skills、Hooks、SDK 的可维护演进 |

## Rule 内容原则

- 短小、明确、可执行。
- 引用对应 `docs/` 文件作为规范来源。
- 不在 Rule 中重复大段模板。
- 用强制语气描述门禁和禁止事项。

## D 阶段落地位置

```text
.cursor/rules/
  managed-rd-governance.mdc
  agent-communication.mdc
  product-workflow.mdc
  architecture-workflow.mdc
  engineering-workflow.mdc
  testing-quality.mdc
  delivery-workflow.mdc
  cursor-mvp-evolution.mdc
```
