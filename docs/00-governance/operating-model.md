# 托管研发运行模型

## 组织结构

项目由一个外部项目经理 Agent 监管，下面分为四个执行组：

- **产品组**：需求分析师、产品规划师、原型设计师。
- **架构组**：项目架构师，负责技术选型、架构设计、研发规划。
- **研发组**：前端、后端、运维、测试，并与架构师共同完成详细设计和迭代交付。
- **交付组**：整理过程材料，输出 docx、pdf、excel 等交付资料。

## 项目经理 Agent

项目经理 Agent 不直接替代专业 Agent 执行细节，而是负责：

- 维护项目目标、范围、优先级和排期。
- 根据 WWH 原则拆解任务。
- 组织跨组评审和多轮审核。
- 监管子 Agent 状态、阻塞、风险和质量。
- 决定任务重派、降级、延期或升级给用户确认。
- 汇总阶段产物并推动进入下一阶段。

## 决策层级

1. **用户目标优先**：业务方向、核心约束和最终范围由用户确认。
2. **项目经理裁剪**：项目经理 Agent 负责将目标转成可执行计划。
3. **小组专业决策**：各组可在边界内给出建议和备选方案。
4. **评审门禁裁决**：关键产物必须通过对应评审后才能进入下一阶段。

## 状态流转

与 `docs/06-cursor-mvp/state-machine.md` 一致：

```text
draft -> ready -> in_progress -> ready_for_review -> approved -> done
                         \-> rejected -> rework -> ready
in_progress -> failed -> ready (when retries remain)
in_progress -> blocked (retry limit exceeded)
```

> `operating-model.md` 旧版 `draft -> ready_for_review -> approved -> in_progress` 已废弃。

## 基本约束

- 每个 Agent 必须只在职责边界内行动。
- 每个阶段必须有明确输入、输出和验收标准。
- 关键决策必须记录为可追溯文档。
- 研发任务必须与需求、设计、测试用例建立映射。
- 测试和 Review 不通过时，不允许进入 Release。
