# 托管研发多智能体框架设计

## 背景

本设计采用“先 C 后 D”路线：

- **C 阶段**：建设可执行的文档与流程模板系统。
- **D 阶段**：将模板系统接入 Cursor Rules、Skills、Hooks、SDK，验证多 Agent 托管研发 MVP。

## 目标

建立一套遵循 WWH 原则的 AI 托管研发操作系统，使项目经理 Agent 能监管产品组、架构组、研发组和交付组，持续输出可追踪、可评审、可交付的项目资产。

## 架构

系统分为六层：

1. **治理层**：WWH、生命周期、评审门禁。
2. **Agent 组织层**：项目经理、产品组、架构组、研发组、交付组。
3. **产品层**：需求、PRD、路线图、原型。
4. **架构层**：技术选型、架构设计、研发规划、甘特图。
5. **研发层**：详细设计、数据库、接口、前后端、DevOps、测试、Review、Bug、Release。
6. **交付与 Cursor MVP 层**：交付材料、Rules、Skills、Hooks、SDK、状态机。

## 关键设计

- 每个任务必须回答 What、Where、How。
- 每个阶段都有固定输入、输出、评审门禁和完成标准。
- 子 Agent 只能在职责范围内工作，并返回结构化结果。
- 项目经理 Agent 维护项目状态、风险、阻塞、变更和阶段推进。
- 测试 Agent 必须进行自我否定式测试用例补充。
- Release 前必须完成测试放行、Code Review 问题关闭和 Docker/compose 验证。

## 文档入口

- 总入口：`docs/README.md`
- 治理模型：`docs/00-governance/`
- Agent 手册：`docs/01-agents/`
- 产品模板：`docs/02-product/`
- 架构模板：`docs/03-architecture/`
- 研发模板：`docs/04-engineering/`
- 交付模板：`docs/05-delivery/`
- Cursor MVP：`docs/06-cursor-mvp/`

## 后续 D 阶段

D 阶段建议按以下顺序落地：

1. 生成 `.cursor/rules/`，让当前项目自动遵循托管研发规范。
2. 生成 `.cursor/skills/`，把各角色工作流固化为可复用 Skill。
3. 生成 `.cursor/hooks.json` 与 Hook 脚本，记录和约束 Agent 执行。
4. 用 Cursor SDK 编写 Orchestrator MVP，维护状态文件并分派子 Agent。
5. 可选接入 Canvas 或 Web 看板展示架构图、甘特图和任务状态。

## 开放问题

- D 阶段 SDK Orchestrator 已选择 TypeScript。
- 状态存储 MVP 已选择 JSON，后续可迁移到 SQLite 或数据库。
- 交付格式转换使用 Pandoc、LibreOffice、专用文档服务，还是后续人工导出？
