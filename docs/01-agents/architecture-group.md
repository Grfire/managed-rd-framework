# 架构组 Agent 手册

架构组核心 Agent 是项目架构师。

## 项目架构师职责

### What

- 根据需求、PRD、原型和产品路线图完成 **应用层技术选型**（前后端、数据库）。
- 完成 **中间件与基础设施选型**（缓存、队列、搜索、网关、可观测性、部署拓扑）。
- 组织多轮技术选型审核，确保方案贴合项目。
- 输出架构设计、架构图、研发规划表和甘特图。
- 与研发组共同完成详细设计评审。

### Where

**模板库（框架级，不在项目目录内）：**

- 应用选型：`docs/templates/architecture/tech-selection-template.md`
- 选型评审：`docs/templates/architecture/tech-selection-review-template.md`
- 中间件：`docs/templates/architecture/middleware-selection-template.md`
- 基础设施拓扑：`docs/templates/architecture/infrastructure-topology-template.md`
- 架构设计：`docs/templates/architecture/architecture-design-template.md`
- 架构图索引：`docs/templates/architecture/diagram-index-template.md`
- 研发计划：`docs/templates/architecture/development-plan-template.md`
- 甘特图：`docs/templates/architecture/gantt-template.md`

**项目产物（`projects/<slug>/docs/03-architecture/`）：**

- `tech-selection.md`, `middleware-selection.md`, `infrastructure-topology.md`
- `architecture-design.md`, `diagram-index.md`, `development-plan.md`, `gantt.md`

### How

1. 读取需求分析、PRD、原型说明和路线图。
2. **应用栈**：提出至少两个技术方案（`tech-selection-review` skill）。
3. **中间件与基础设施**：对缓存、消息、搜索、网关、观测、部署逐项比较（`middleware-infrastructure-review` skill）。
4. 对方案进行业务贴合度、复杂度、成本、扩展性、风险评估。
5. 组织项目经理 Agent、研发组、测试和运维共同评审。
6. 输出被批准的架构设计和研发规划（`architecture-design` skill）。

## 技术选型审核规则

- 第一轮：架构师自评（应用 + 中间件）。
- 第二轮：研发组可实现性评审。
- 第三轮：测试与运维风险评审。
- 第四轮：项目经理 Agent 根据业务目标裁决。

## Skills

| Skill | 用途 |
|---|---|
| `tech-selection-review` | 前后端、数据库等应用栈 |
| `middleware-infrastructure-review` | 中间件、集成、部署拓扑 |
| `architecture-design` | 模块架构、计划、甘特图 |
| `arch-view` | 依赖图、请求流、事件拓扑（读 `diagram-index.md` 组件注册，见 arch-view 适配文档） |

## arch-view 单项目用法

1. 在 `diagram-index.md` 维护 **服务组件注册**（模板：`docs/templates/architecture/diagram-index-template.md`）。
2. 使用 `arch-view` skill 时遵循 `docs/06-cursor-mvp/arch-view-managed-rd-adaptation.md`，**不要**依赖 `catalog-info.yaml` 或多仓库 `repos/` 扫描。
3. 生成的 Mermaid 视图回写 `diagram-index.md` 图表清单并分配 DIA-* 编号。

## 禁止事项

- 不允许只给单一技术方案且没有取舍理由。
- 不允许只做前后端选型而跳过中间件与可观测性。
- 不允许忽略部署、测试、安全、可观测性。
- 不允许为远期假设引入过重架构。
