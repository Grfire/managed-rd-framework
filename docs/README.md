# 托管研发多智能体框架

本目录定义一套“先 C 后 D”的托管研发框架：

- **C 阶段**：形成文档模板、Agent 操作手册、任务协议、状态流转和交付物规范。
- **D 阶段**：把 C 阶段的规范接入 Cursor Rules、Skills、Hooks、SDK 与任务看板，跑通多 Agent MVP。

## WWH 原则

- **What**：当前阶段要产出什么，验收标准是什么。
- **Where**：产物放在哪里，责任 Agent 是谁，依赖哪些上游材料。
- **How**：按什么流程、模板、评审门禁和状态机执行。

## 目录

- `00-governance/`：治理模型、生命周期、评审门禁、**变更与返工**。
- `templates/`：**文档模板库**（项目目录不复制模板）。
- `01-agents/`：项目经理与各 Agent 小组职责、通信协议。
- `02-product/`：框架自举的产品产物（非模板）。
- `03-architecture/`：技术选型、架构设计、图表索引、研发计划。
- `04-engineering/`：详细设计、数据库、接口、前后端、DevOps、测试、Review、Bug、Release。
- `05-delivery/`：交付材料与导出结构。
- `06-cursor-mvp/`：后续 Cursor MVP 的 Rules、Skills、Hooks、SDK 与状态机设计。
