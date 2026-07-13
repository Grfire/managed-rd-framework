# Managed R&D Framework · 托管研发框架

> 一套让一组 AI Agent 按标准研发流程（SOP）自动交付项目的框架。
> 你只需描述需求，框架会驱动「项目经理 + 产品/架构/研发/交付」多个角色，经过 G1–G8 评审门禁，从需求一路推进到交付。

Cursor 托管研发多智能体框架：SOP 链条、ReAct 证据门禁、模型分级、Skills/Rules/Hooks、可选 CLI Orchestrator。

## Quick start

```bash
npm install
npm run build
npm run typecheck    # 可选，确认环境正常
```

在 Cursor 中打开本目录，对项目经理 Agent 说：

```text
你是托管研发项目经理 Agent，使用 managed-rd-orchestrator skill。
新建项目「团队 Wiki」，需求：Markdown 编辑与全文搜索，角色权限，MVP 用 TypeScript + PostgreSQL。
请完成：项目初始化 → 需求分析 → 全流程推进到交付。除非 needs_user，否则不要打断我。
```

---

## 目录

1. [这套框架是做什么的](#1-这套框架是做什么的)
2. [核心概念](#2-核心概念)
3. [两种使用方式](#3-两种使用方式)
4. [方式一：Cursor 会话主控（推荐）](#4-方式一cursor-会话主控推荐)
5. [方式二：CLI 命令行](#5-方式二cli-命令行)
6. [完整流程走一遍](#6-完整流程走一遍)
7. [评审门禁 G1–G8](#7-评审门禁-g1g8)
8. [Bug 修复与需求变更](#8-bug-修复与需求变更)
9. [增量迭代](#9-增量迭代)
10. [查看进度](#10-查看进度)
11. [常见问题排查](#11-常见问题排查)
12. [命令速查表](#12-命令速查表)
13. [目录结构](#13-目录结构)
14. [延伸阅读](#14-延伸阅读)

---

## 1. 这套框架是做什么的

传统上，一个软件项目要经过：需求分析 → 产品设计 → 架构设计 → 详细设计 → 编码 → 测试 → 发布 → 交付。每个环节由不同角色负责，环节之间要评审把关。

这套框架把整个流程**编码成一个可执行的状态机**，让 AI Agent 扮演各个角色自动推进，同时用**评审门禁**和**证据校验**保证质量——不会因为 Agent「嘴上说完成了」就放行。

**你得到的**：描述一句需求，框架自动产出全套研发文档（需求分析、PRD、架构设计、详细设计、测试报告、发布物料、交付包），每一步都有评审记录和可追溯的证据。

---

## 2. 核心概念

| 概念 | 含义 |
|------|------|
| **项目经理 Agent（PM）** | 总控。负责分派任务、跑评审门禁、推进阶段。你主要和它对话。 |
| **角色组** | 产品组、架构组、研发组、交付组。PM 把任务分派给它们执行。 |
| **阶段（Phase）** | 项目生命周期：`需求 → 产品设计 → 架构 → 详细设计 → 工程 → 测试 → 发布 → 交付 → 完成`。 |
| **任务（Task）** | 阶段内的具体工作，有明确的输入/输出/验收标准。共 20 个任务组成一张依赖图。 |
| **评审门禁（Gate）G1–G8** | 每个阶段结束的质量关卡。不通过不能进下一阶段。 |
| **WWH** | 每个任务必须回答 What（做什么）/ Where（写到哪）/ How（怎么做）。 |
| **ReAct 证据** | 铁律：**没有新鲜证据就不能声称完成或通过**。证据 = 执行命令的真实输出（含 exit code）。 |

---

## 3. 两种使用方式

| 方式 | 适合谁 | 特点 |
|------|--------|------|
| **Cursor 会话主控**（推荐） | 所有人 | 直接和 PM Agent 对话，不用记命令。PM 自己在后台处理一切。 |
| **CLI 命令行** | 需要批量/无人值守自动化 | 用 `npm run rd:*` 命令直接驱动，适合脚本化。 |

两者操作的是同一份状态（`state.json`），可以混用。

---

## 4. 方式一：Cursor 会话主控（推荐）

在 Cursor 里打开本框架目录，直接对 AI 说话即可。PM Agent 会调用 `managed-rd-orchestrator` skill 接管全流程。

### 启动新项目（一句话说完需求）

```text
你是托管研发项目经理 Agent，使用 managed-rd-orchestrator skill。

新建项目「团队 Wiki」，需求如下：
- Markdown 编辑与全文搜索
- 工作区与页面层级管理
- 角色权限：admin / editor / viewer
- MVP 3 个月，技术栈 TypeScript + PostgreSQL

请完成：项目初始化 → 需求分析 → 全流程推进到交付。
除非必须我决策（needs_user），否则不要打断我。
```

PM 会自动：建项目 → 分派需求分析 → 跑 G1 → 分派产品组 → 跑 G2 → …… 一路推进，只在必要时找你。

### 继续已有项目

```text
你是托管研发项目经理 Agent。
当前项目：projects/team-wiki/
请读取 state.json，汇报进度并继续推进下一阶段。
```

### 切换项目

```text
项目经理，列出所有项目，切换到 demo-crm，继续架构阶段。
```

### PM 什么时候会打断你

只在这四种情况：

- 业务需求有歧义，无法从 brief 推断
- 重大技术选型需要你拍板
- 某个门禁结论是 `needs_user`（需人工确认）
- 某个任务 `blocked` 且超过重试上限

---

## 5. 方式二：CLI 命令行

所有命令在**框架根目录**运行，用 `--project <slug>` 指定项目（或先 `rd:use` 设为默认）。

### 最小工作流（4 步走完全流程）

```bash
# 1. 新建项目
npm run rd:new -- --name "团队 Wiki" --slug team-wiki

# 2. 录入需求，生成任务图
npm run rd:intake -- --project team-wiki --brief "Markdown 编辑与全文搜索，工作区页面层级，角色权限，MVP 用 TS + PostgreSQL"

# 3. 跑流水线（dry-run：只模拟，不真调 AI）
npm run rd:pipeline -- --project team-wiki

# 3'. 真实执行（调用 Cursor SDK 让 AI 真正产出文档，需先配 API key）
export CURSOR_API_KEY=你的key
npm run rd:verify-execute                                  # 先验证 key 和 SDK 可用
npm run rd:pipeline -- --project team-wiki --execute

# 4. 查看进度
npm run rd:status -- --project team-wiki
npm run rd:dashboard -- --project team-wiki               # 生成 HTML 看板
```

### dry-run vs --execute

| 模式 | 行为 | 用途 |
|------|------|------|
| **dry-run**（默认） | 只记录会发给 AI 的 prompt，模拟任务完成，不真调 AI | 验证流程、调试任务图、不花 token |
| **--execute** | 真正调用 Cursor SDK，AI 实际产出文档和代码 | 真实交付。需 `CURSOR_API_KEY` |

> dry-run 只模拟「任务完成」，不会真正产出文件。dry-run 下门禁会因「产物缺失」而 rejected —— 这是**正常的**，说明门禁在工作。要跑通全流程需用 `--execute`，或手动补齐产物文件。

SDK 执行模式需 `CURSOR_API_KEY`。

---

## 6. 完整流程走一遍

```text
用户 brief
  → [PM 初始化项目]
  → 需求分析          → G1 需求评审
  → 产品 PRD + 原型   → G2 产品评审
  → 技术选型 + 架构   → G3 架构评审（含技术选型）
  → 详细设计（DB/API/前后端/测试/运维）→ G5 详细设计评审
  → 工程实现（前后端）→ G6 Code Review
  → 测试闭环          → G7 测试放行（需产品测试证据）
  → 发布物料          → G8 Release 评审
  → 交付导出（Pandoc）→ rd:export-delivery
  → 交付包            → G8 交付评审（校验 manifest + 导出文件哈希）
  → 完成 ✅
```

每个门禁通过后，PM 会：把该阶段任务标记 `done` → 推进到下一阶段 → 解锁下游任务。全部完成后项目进入 `completed`。

**产出物**都写在 `projects/<slug>/docs/` 下，按阶段分目录（`02-product`、`03-architecture`、`04-engineering`、`05-delivery`）。

---

## 7. 评审门禁 G1–G8

| 门禁 | 阶段 | 把关内容 |
|------|------|---------|
| **G1** | 需求 | 需求可读、可追踪、可验收 |
| **G2** | 产品 | PRD 覆盖核心需求；原型能指导研发 |
| **G3** | 架构 | 技术选型有 ≥2 方案对比；架构/拓扑清晰（合并 G3+G4） |
| **G5** | 详细设计 | DB/API/前后端/测试/运维设计一致 |
| **G6** | 工程 | 代码实现需求与设计；含测试 |
| **G7** | 测试 | 用例通过；**必须有 product-test-evidence.json（P0 全 pass）** |
| **G8** | 发布+交付 | Release：compose/发布说明；Delivery：导出 manifest + docx/pdf 哈希校验 |

**门禁结论**：`approved` / `approved_with_changes`（通过）· `rejected`（阻塞）· `needs_user`（需人工决策，fail-closed）

### 手动处理卡住的门禁

```bash
npm run rd:blocked-gates
npm run rd:approve-gate -- --project <slug> --gate G7 --phase testing --verdict approved --note "人工复核通过"
```

---

## 8. Bug 修复与需求变更

在 Cursor 会话里对 PM 描述 Bug 或变更，PM 会用 `change-impact-rework` skill 做影响评估。

| 类型 | 触发 | 重过门禁 |
|------|------|---------|
| **R1 热修复** | S0/S1 Bug | G6（局部）、G7 |
| **R2 设计增量** | API/DB/边界变化 | G5、G6、G7 |
| **R3 需求变更** | PRD 范围变化 | G2 起级联 |
| **R4 架构级变更** | 中间件/拓扑变化 | G3、G5、G6、G7 |

CLI：

```bash
npm run rd:rework -- --project <slug> --file docs/04-engineering/change-impact-assessment.md
```

S0/S1 Bug **未关闭时不能发布**。

---

## 9. 增量迭代

```bash
npm run rd:spawn-iteration -- --project <slug> --iteration M2.5
npm run rd:spawn-iteration -- --project <slug> --iteration M2.5 --include-design
```

或在会话里对 PM 说：「启动 M2.5 迭代，增加 XX 功能。」

---

## 10. 查看进度

```bash
npm run rd:status -- --project <slug>
npm run rd:dashboard -- --project <slug>              # 一次性生成看板
npm run rd:dashboard -- --project <slug> --watch     # 监听 state/logs 自动刷新
```

打开 `projects/<slug>/.managed-rd/dashboard/index.html`。

---

## 11. 常见问题排查

**Q: dry-run 时门禁 rejected，提示「产物缺失」？**  
正常。用 `--execute` 真跑，或手动补齐 `docs/` 产物（每文件 >80 字节）。

**Q: pipeline stalled: no ready tasks？**  
检查 `failed`/`blocked` 任务或依赖链。同阶段串行依赖已在编排器中自动解锁（`ready_for_review` 即视为同阶段上游完工）。

**Q: G7 通不过？**  
需 `docs/04-engineering/product-test-evidence.json`（`product-test-v1`，P0 全 pass，`verdict: ready_for_release`）。

**Q: G8 delivery 通不过？**  
先运行 `npm run rd:export-delivery`（需安装 Pandoc：`brew install pandoc`），生成 `docs/05-delivery/exports/` 与 `.managed-rd/delivery-export-manifest.json`。

**Q: 想重新开始？**  
`npm run rd:intake -- --project <slug> --brief "..." --reset`（会备份旧 state）。

**Q: Shell 守卫拦截？**  
把命令片段加入 `projects/<slug>/.managed-rd/shell-allowlist.txt`。

---

## 12. 命令速查表

| 命令 | 作用 |
|------|------|
| `rd:new -- --name "X" [--slug x]` | 新建项目 |
| `rd:list` | 列出所有项目 |
| `rd:use -- --project <slug>` | 设为默认项目 |
| `rd:intake -- --project <slug> --brief "..."` | 录入需求，生成任务图 |
| `rd:pipeline -- --project <slug> [--execute]` | 跑流水线 |
| `rd:status -- --project <slug>` | 查看进度摘要 |
| `rd:dashboard -- --project <slug> [--watch]` | HTML 看板（可选监听刷新） |
| `rd:export-delivery -- --project <slug> [--format docx\|pdf\|all] [--dry-run]` | Pandoc 交付导出 + manifest |
| `rd:rework -- --project <slug> --file <评估文档>` | 应用变更返工 |
| `rd:spawn-iteration -- --project <slug> --iteration M2.5` | 生成增量迭代任务 |
| `rd:approve-gate -- --gate G7 --phase testing --verdict approved --note "..."` | 手动记录门禁裁决 |
| `rd:blocked-gates` | 列出等待决策的门禁 |
| `rd:verify-execute` | 检查 API key 和 SDK |

> `--project <slug>` 可换 `--dir <路径>`；`rd:use` 设默认后可省略 `--project`。

---

## 13. 目录结构

```text
框架根/
├── .cursor/            # Cursor 规则、技能、钩子
├── docs/               # 治理文档、模板、SOP（事实源）
│   ├── 00-governance/  # WWH、生命周期、评审门禁、ReAct 证据协议
│   ├── 01-agents/      # 各角色 Agent 职责
│   └── 06-cursor-mvp/  # 会话控制、SOP 链、模型分级等
├── src/managed-rd/     # 编排引擎源码
├── projects/           # 业务项目（互相隔离，默认 gitignore）
│   └── <slug>/
│       ├── docs/       # 本项目产出的所有文档
│       ├── src/        # 本项目产出的代码
│       └── .managed-rd/
│           ├── state.json
│           ├── logs/
│           └── dashboard/index.html
└── .managed-rd/        # 框架配置与项目注册表
```

---

## 14. 延伸阅读

- SOP 链条：`docs/06-cursor-mvp/production-sop-chain.md`
- 多项目工作区：`docs/06-cursor-mvp/multi-project-workspace.md`
- 会话主控：`docs/06-cursor-mvp/cursor-session-control.md`
- 模型分级：`docs/06-cursor-mvp/model-tier-policy.md`
- ReAct 证据：`docs/00-governance/react-evidence-protocol.md`
- 交付导出：`docs/05-delivery/export-toolchain.md`
- 门禁注册表：`docs/00-governance/gate-registry.md`

---

**一句话上手**：在 Cursor 里说「你是托管研发项目经理，新建项目 XX，需求是……，推进到交付」，剩下的交给框架。
