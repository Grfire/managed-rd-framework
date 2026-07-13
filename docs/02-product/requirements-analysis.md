# 需求分析文档

## 概览

- 项目名称：Managed R&D Project（托管研发多智能体框架）
- 需求分析师：requirements-analyst
- 版本：0.1.0
- 状态：approved

## 原始输入保留

> 来源：`docs/02-product/raw-requirements-template.md`（2026-07-01）

```text
（原始需求模板未填写。项目信息、原始输入、初步标签、待澄清问题均为空。）
```

## 业务目标

1. 建立一套遵循 WWH 原则的 AI 托管研发操作系统，使项目经理 Agent 能监管产品组、架构组、研发组和交付组，持续输出可追踪、可评审、可交付的项目资产。
2. 采用“先 C 后 D”路线：C 阶段建设文档与流程模板系统；D 阶段将模板系统接入 Cursor Rules、Skills、Hooks、SDK，验证多 Agent 托管研发 MVP。
3. 使每个任务、文档、评审和 Bug 修复均可回答 What、Where、How，并通过编号在需求、设计、测试、代码之间建立追踪关系。

## 用户角色

| 角色 | 目标 | 痛点 | 权限范围 |
|---|---|---|---|
| 用户 / 业务方 | 表达业务目标与约束，确认范围与关键决策 | 需求分散、难以追踪 Agent 产出质量 | 确认业务方向、核心约束、最终范围 |
| 项目经理 Agent | 拆解任务、监管状态、组织评审、推动阶段推进 | 子 Agent 产出不一致、状态不可见、门禁缺失 | 任务分派、优先级裁剪、评审裁决、风险升级 |
| 需求分析师 | 将杂乱需求整理为结构化需求文档 | 原始输入不完整、表述冲突 | 产品组职责内产出需求分析、用户故事、验收标准 |
| 产品规划师 | 产出 PRD、路线图、里程碑 | 需求优先级与依赖关系不清晰 | 产品组职责内规划功能排布 |
| 原型设计师 | 设计页面清单、用户流程、交互说明 | PRD 与原型脱节 | 产品组职责内产出原型说明 |
| 项目架构师 | 技术选型、架构设计、研发规划 | 需求与架构边界模糊 | 架构组职责内产出技术方案与图表 |
| 研发组（前端/后端/运维/测试） | 按详细设计实现功能并通过测试与 Review | 设计与实现不一致、测试覆盖不足 | 研发组职责内编码、测试、部署 |
| 交付组 | 整理过程材料并输出 docx/pdf/excel | 文档版本与编号不一致 | 交付组职责内整理交付包 |

## 需求清单

| 需求编号 | 原始来源 | 整理后描述 | 优先级 | 状态 | 验收标准 |
|---|---|---|---|---|---|
| REQ-001 | `docs/superpowers/specs/2026-07-01-managed-rd-design.md` §目标 | 系统必须遵循 WWH 治理：每个任务/文档/评审均定义 What（目标与验收）、Where（责任与路径）、How（模板、步骤、门禁） | must | clear | 任意任务卡片或 Agent 通信协议均包含完整 WWH 字段；缺失时 Hook 或 Orchestrator 可识别并拦截/提醒 |
| REQ-002 | `docs/superpowers/specs/2026-07-01-managed-rd-design.md` §架构 | 建立六层能力：治理层、Agent 组织层、产品层、架构层、研发层、交付与 Cursor MVP 层 | must | clear | `docs/` 目录结构与六层一一对应；每层有明确输入/输出模板 |
| REQ-003 | `docs/superpowers/specs/2026-07-01-managed-rd-design.md` §背景 | C 阶段：形成文档模板、Agent 手册、任务协议、状态流转和交付物规范 | must | clear | C 阶段模板与手册存在于 `docs/00-governance/` 至 `docs/06-cursor-mvp/`；可被下游 Agent 引用 |
| REQ-004 | `docs/superpowers/specs/2026-07-01-managed-rd-design.md` §背景、§后续 D 阶段 | D 阶段：将 C 阶段规范接入 Cursor Rules、Skills、Hooks、SDK 与状态机 | must | clear | `.cursor/rules/`、`.cursor/skills/`、`.cursor/hooks.json`、`src/managed-rd/` 可运行；dry-run 与 execute 模式均可验证 |
| REQ-005 | `docs/00-governance/operating-model.md` §组织结构 | 项目经理 Agent 监管四个执行组：产品组、架构组、研发组、交付组 | must | clear | 各组职责在 `docs/01-agents/` 有独立手册；任务 `owner` 字段可映射到对应 Agent |
| REQ-006 | `docs/00-governance/operating-model.md` §项目经理 Agent | 项目经理 Agent 负责维护目标/范围/排期、WWH 拆解、跨组评审、状态/风险/质量监管、任务重派与阶段推进 | must | clear | Orchestrator 可读取状态、选择 ready 任务、更新任务状态、记录风险与决策 |
| REQ-007 | `docs/00-governance/review-gates.md` | 实施 G1–G8 评审门禁（需求、产品、技术选型、架构、详细设计、Code Review、测试放行、Release 与交付） | must | clear | 每道门禁有评审问题清单；结论记录为 `approved` / `approved_with_changes` / `rejected` |
| REQ-008 | `docs/00-governance/lifecycle.md` | 支持完整项目生命周期：启动 → 需求 → 产品规划与原型 → 架构 → 详细设计 → 迭代研发 → 测试闭环 → Release → 交付 | must | clear | 状态机 `project.phase` 覆盖上述阶段；每阶段有主责 Agent 与输入/输出定义 |
| REQ-009 | `docs/06-cursor-mvp/state-machine.md` | 任务、产物、Bug 均有独立状态机及流转规则 | must | clear | `.managed-rd/state.json`  schema 与状态机文档一致；未通过评审的产物不得作为下游输入 |
| REQ-010 | `docs/06-cursor-mvp/cursor-sdk-orchestrator-design.md` §已实现 MVP | 提供 TypeScript CLI Orchestrator（`rd:init`、`rd:status`、`rd:add-task`、`rd:run`、`rd:run --execute`） | must | clear | 上述命令可执行；dry-run 生成 prompt 到 `.managed-rd/runs/`；execute 需 `CURSOR_API_KEY` |
| REQ-011 | `docs/06-cursor-mvp/cursor-sdk-orchestrator-design.md` §状态存储 | MVP 使用 JSON 文件存储项目状态（`.managed-rd/state.json` 等） | must | clear | 状态文件包含 project、tasks、artifacts、runs、risks、decisions；`rd:status` 可输出摘要 |
| REQ-012 | `docs/06-cursor-mvp/cursor-sdk-orchestrator-design.md` §监管策略 | 每个 run 记录 agentId/runId；任务有重试上限；失败不得静默进入下一阶段；阻塞须回到 PM 或用户确认 | must | clear | run 记录完整；失败超过 retryLimit 进入 `blocked`；execute 成功后任务进入 `ready_for_review` |
| REQ-013 | `docs/06-cursor-mvp/cursor-sdk-orchestrator-design.md` §任务输入格式 | 任务 JSON 必须含 title、phase、owner、wwh；推荐含 id、priority、dependencies、inputs、outputs、acceptanceCriteria、constraints、retryLimit | must | clear | `.managed-rd/examples/requirements-task.json` 符合 schema；Hook 校验 WWH/输入/输出/验收标准 |
| REQ-014 | `docs/06-cursor-mvp/cursor-rules-design.md` | 将托管研发规范转化为 8 条 Cursor Rules（治理、通信、产品/架构/研发/交付工作流、测试质量、MVP 演进） | should | clear | `.cursor/rules/` 存在对应 8 个 `.mdc` 文件；Rule 引用 `docs/` 规范来源 |
| REQ-015 | `docs/06-cursor-mvp/cursor-skills-design.md`、`docs/06-cursor-mvp/skill-registry.md` | 为各角色固化 Cursor Skills（需求分析、产品规划、架构设计、工程执行、测试自我否定、交付打包等） | should | clear | `.cursor/skills/` 覆盖 registry 中 Required 技能；Skill 描述含输入/输出/质量门槛 |
| REQ-016 | `docs/06-cursor-mvp/cursor-hooks-design.md` | 通过 Hooks 实现子 Agent 启动校验、结果记录、Shell 守卫、文件编辑一致性检查、会话总结 | should | clear | 6 个 Hook 脚本已实现；日志写入 `.managed-rd/logs/*.jsonl`；高风险 Shell 命令 fail closed |
| REQ-017 | `docs/01-agents/agent-communication-protocol.md` | 子 Agent 必须使用结构化通信协议返回结果（含 status、summary、artifacts、risks、blockers） | must | clear | 子 Agent 响应格式与协议文档一致；Orchestrator 可解析并更新状态 |
| REQ-018 | `docs/superpowers/specs/2026-07-01-managed-rd-design.md` §关键设计 | 子 Agent 只能在职责范围内工作 | must | clear | 任务 owner 与 Agent 手册职责匹配；越界任务在分派前被识别 |
| REQ-019 | `docs/superpowers/specs/2026-07-01-managed-rd-design.md` §关键设计 | 测试 Agent 必须进行自我否定式测试用例补充 | must | clear | 测试计划/报告包含反向质疑与边界补充记录 |
| REQ-020 | `docs/superpowers/specs/2026-07-01-managed-rd-design.md` §关键设计 | Release 前必须完成测试放行、Code Review 问题关闭和 Docker/compose 验证 | must | clear | G7/G6/G8 门禁通过；Release 包含镜像、compose、Release Note |
| REQ-021 | `docs/05-delivery/delivery-checklist.md` | 交付组输出 docx、pdf、excel 及完整过程材料 | should | clear | 交付清单全部勾选；需求/功能/接口/测试编号一致 |
| REQ-022 | `docs/00-governance/operating-model.md` §基本约束 | 研发任务必须与需求、设计、测试用例建立映射 | must | clear | 需求编号可在 PRD、设计、测试、代码中追踪 |
| REQ-023 | `docs/02-product/raw-requirements-template.md` | 用户提供具体业务场景、用户原话、会议纪要等原始需求 | must | needs_clarification | 原始需求模板已填写；每条用户原话可映射到至少一条 REQ 编号 |
| REQ-024 | `docs/superpowers/specs/2026-07-01-managed-rd-design.md` §开放问题 | 明确交付格式转换方案（Pandoc、LibreOffice、专用服务或人工导出） | should | needs_clarification | 技术方案文档记录选型、工具链与 PoC 结果 |
| REQ-025 | `docs/superpowers/specs/2026-07-01-managed-rd-design.md` §后续 D 阶段 | 可选接入 Canvas 或 Web 看板展示架构图、甘特图和任务状态 | could | needs_clarification | 范围（只读看板 vs 可编辑）、接入时机、技术栈已确认 |
| REQ-026 | `docs/superpowers/specs/2026-07-01-managed-rd-design.md` §开放问题 | 状态存储从 JSON 迁移到 SQLite 或数据库的时机与方案 | could | needs_clarification | 迁移触发条件、schema 设计、兼容策略已文档化 |
| REQ-027 | `docs/02-product/raw-requirements-template.md` §初步标签 | 明确本项目的具体业务目标、目标用户、关键场景（非框架自身元需求） | must | needs_clarification | 业务目标与用户角色表填写完整且与原始输入一致 |
| REQ-028 | `docs/06-cursor-mvp/cursor-sdk-orchestrator-design.md` §未来扩展 | 自动生成 PR、自动执行测试和 Release | could | needs_clarification | 自动化范围、触发条件、人工确认点已定义 |

## 用户故事

```text
作为 用户 / 业务方，
我希望 用自然语言或会议纪要表达项目想法并由 Agent 团队结构化整理，
以便 我能确认范围并持续追踪产出质量，而不必手动维护全部文档。

作为 项目经理 Agent，
我希望 按 WWH 拆解任务并分派给各专业子 Agent，
以便 项目状态、风险、阻塞和阶段推进可程序化监管。

作为 需求分析师，
我希望 将原始需求整理为带编号、来源、验收标准的需求清单，
以便 下游 PRD 与 G1 评审可直接使用。

作为 产品规划师，
我希望 基于已确认需求产出 PRD 和路线图，
以便 架构组与研发组按优先级和依赖关系执行。

作为 项目架构师，
我希望 在 PRD 和原型基础上完成技术选型与架构设计，
以便 研发组有清晰模块边界与部署拓扑。

作为 研发组成员，
我希望 详细设计、接口、数据库、测试计划先于编码就绪，
以便 实现与需求/设计保持一致且可测试。

作为 测试 Agent，
我希望 在常规用例之外执行自我否定式边界补充，
以便 高风险路径在 Release 前被覆盖。

作为 交付组，
我希望 自动或半自动汇总过程材料并导出 docx/pdf/excel，
以便 用户获得格式一致、编号可追溯的交付包。
```

## 约束与假设

### 约束

- 每个 Agent 必须只在职责边界内行动（`docs/00-governance/operating-model.md`）。
- 未通过评审的产物不能作为下游输入（`docs/06-cursor-mvp/state-machine.md`）。
- S0/S1 Bug 未关闭时不能 Release（`docs/06-cursor-mvp/state-machine.md`）。
- execute 模式依赖 `CURSOR_API_KEY`（`docs/06-cursor-mvp/cursor-sdk-orchestrator-design.md`）。
- 不得删除或静默忽略不清晰的用户需求；须标记为 `needs_clarification`。
- 不得为未提供的用户事实编造业务细节。

### 假设

- 当前项目首要目标是建设并验证托管研发框架本身（C/D 阶段），而非某一垂直行业应用。
- D 阶段 SDK Orchestrator 技术选型为 TypeScript（设计文档已确认）。
- MVP 状态存储为 JSON 文件（设计文档已确认）。
- 原始需求模板为空是暂时状态，G1 评审前需由用户或项目经理补充。

## 冲突与缺口

| 编号 | 描述 | 影响 | 建议处理 |
|---|---|---|---|
| GAP-001 | `raw-requirements-template.md` 未填写任何用户原话或业务标签 | 无法验证框架需求是否服务于真实业务场景；REQ-023、REQ-027 阻塞 | G1 评审前由用户填写原始需求，或 PM Agent 组织需求采集会话 |
| GAP-002 | 设计文档同时描述 C 阶段（模板建设）与 D 阶段（Cursor 集成），部分 D 能力已实现而 C 模板仍多为占位 | 阶段完成度判断标准不清 | PM Agent 定义 C/D 完成检查清单，标注每项 current/done/todo |
| GAP-003 | 交付格式（docx/pdf/excel）实现路径未决（开放问题） | REQ-021、REQ-024 无法进入实现 | 架构组在 G3 前完成工具链选型对比 |
| CONFLICT-001 | 框架定位为通用操作系统，但当前无具体业务项目驱动 | 优先级排序缺少业务价值锚点 | 用户确认首个试点项目（dogfooding 或外部业务），再排 roadmap |
| CONFLICT-002 | Hooks 设计原则“能审计的先审计，不要过早阻断” vs 监管策略“失败不得静默进入下一阶段” | 实现时需平衡 fail open 与 fail closed | 在 `cursor-hooks-design.md` 中按场景分级（审计/警告/阻断）并更新 Hook 行为表 |
| GAP-004 | 未来扩展（Web 看板、自动 PR、自动 Release）与 MVP 范围边界未正式裁剪 | 可能导致 scope creep | G1/G2 明确 MVP 非目标清单 |

## 待澄清问题

| 编号 | 问题 | 影响范围 | 优先级 | 状态 |
|---|---|---|---|---|
| Q-001 | 本项目的首个具体业务场景是什么？（框架自举 vs 外部应用） | REQ-023、REQ-027、roadmap 优先级 | high | open |
| Q-002 | 谁负责填写 `raw-requirements-template.md`？截止时间？ | G1 评审能否通过 | high | open |
| Q-003 | 交付格式转换采用 Pandoc、LibreOffice、专用服务还是人工？ | REQ-021、REQ-024、交付组工作流 | medium | open |
| Q-004 | Web/Canvas 看板是否纳入 MVP？ | REQ-025、D 阶段排期 | low | open |
| Q-005 | JSON 状态存储何时迁移至 SQLite/数据库？ | REQ-026、Orchestrator 演进 | low | open |
| Q-006 | C 阶段模板“全部完成”的验收标准是什么？ | 阶段推进至 product_design 的条件 | medium | open |

## 需求评审结论

- 结论：**approved_with_changes**（见 `docs/02-product/g1-review-record.md`）
- 评审人：project-manager Agent
- 评审日期：2026-07-01
- 需要返工项（G2 前）：
  - 补充 `raw-requirements-template.md` 原始输入
  - 确认 REQ-023、REQ-027 业务目标与用户角色
  - 裁决 CONFLICT-001（试点项目选择）
  - 关闭 Q-001、Q-002
- 已放行：框架级需求（REQ-001–REQ-022）可进入产品规划阶段
