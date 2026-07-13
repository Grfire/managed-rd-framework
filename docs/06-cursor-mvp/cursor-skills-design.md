# Cursor Skills 设计

## 目标

将多智能体研发过程拆成可复用 Skills，让不同 Agent 在执行时加载对应方法。

## 推荐 Skills

| Skill | 适用 Agent | 作用 |
|---|---|---|
| `managed-rd-orchestrator` | 项目经理 | 监管项目、分派任务、执行评审、重规划 |
| `wwh-governance` | 全部角色 | 按 What/Where/How 组织任务 |
| `agent-dispatch-protocol` | 项目经理、组长 Agent | 统一任务请求和响应协议 |
| `requirements-analysis` | 需求分析师 | 整理原始需求、生成需求分析 |
| `product-planning` | 产品规划师 | 生成 PRD、路线图、优先级 |
| `prototype-design` | 原型设计师 | 输出原型说明和页面路径 |
| `tech-selection-review` | 架构师 | 多方案技术选型和审核 |
| `architecture-design` | 架构师 | 生成架构设计和图表索引 |
| `detailed-design-workshop` | 研发组 | 组织前后端、测试、运维详细设计 |
| `engineering-execution` | 研发组 | 按详细设计执行前端、后端、运维、测试任务 |
| `test-self-challenge` | 测试 Agent | 反向质疑和补充测试用例 |
| `release-packaging` | 运维 Agent | Docker、compose、Release 验证 |
| `delivery-packaging` | 交付组 | 整理 docx/pdf/excel 交付物 |
| `middleware-infrastructure-review` | 架构师 | 中间件、消息、缓存、网关、可观测性 |
| `change-impact-rework` | 项目经理 | Bug/变更影响评估与返工规划 |
| `skill-discovery-curation` | 项目经理 | 发现、评估和分配更多 Skills |

## 可安装开源 Skill 类型

优先查找并安装以下方向的开源 Skills：

- 需求工程：需求澄清、用户故事、验收标准。
- 产品设计：PRD、路线图、原型、用户流程。
- 架构设计：ADR、技术选型、系统图、接口/数据库设计。
- 研发执行：TDD、subagent-driven-development、code review。
- 测试工程：测试用例、边界测试、缺陷分级、回归测试。
- 交付文档：Markdown 到 docx/pdf/excel。
- Cursor 编排：Rules、Hooks、SDK、Automation、Canvas。

## D 阶段落地位置

```text
.cursor/skills/
  managed-rd-orchestrator/SKILL.md
  wwh-governance/SKILL.md
  agent-dispatch-protocol/SKILL.md
  requirements-analysis/SKILL.md
  product-planning/SKILL.md
  prototype-design/SKILL.md
  tech-selection-review/SKILL.md
  architecture-design/SKILL.md
  detailed-design-workshop/SKILL.md
  engineering-execution/SKILL.md
  test-self-challenge/SKILL.md
  release-packaging/SKILL.md
  delivery-packaging/SKILL.md
  middleware-infrastructure-review/SKILL.md
  change-impact-rework/SKILL.md
  skill-discovery-curation/SKILL.md
```

## 维护文件

- Skill 注册表：`docs/06-cursor-mvp/skill-registry.md`
- 维护指南：`docs/06-cursor-mvp/maintenance-guide.md`
