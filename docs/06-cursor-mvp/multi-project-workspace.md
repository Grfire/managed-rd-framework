# 多项目工作区

## 控制方式

| 方式 | 说明 |
|---|---|
| **Cursor 会话（主控）** | 用户与项目经理 Agent 对话；见 `docs/06-cursor-mvp/cursor-session-control.md` |
| **CLI（可选后端）** | `npm run rd:*` 供 PM Agent 批量自动化；**不是**默认用户操作路径 |

## 目标

同一套托管研发框架（工具链、Rules、Skills、Orchestrator）可重复用于多个业务项目，每个项目有独立目录、状态与产物，互不污染。

## 目录模型

```text
<framework-root>/                 # 框架仓库（本 repo）
  docs/00-governance/             # 治理规范（全局，所有项目共用）
  docs/06-cursor-mvp/               # Cursor MVP 设计
  .cursor/rules/                    # 共享 Rules
  .cursor/skills/                   # 共享 Skills
  src/managed-rd/                   # Orchestrator 源码
  projects/                         # 业务项目工作区
    team-wiki/
      docs/                         # 该项目的需求/设计/交付产物
      src/                          # 该项目代码
      .managed-rd/                  # 该项目 state / pipeline / runs
    crm-lite/
  .managed-rd/
    projects-registry.json          # 项目注册表
    active-project                  # 当前默认项目 slug
```

## CLI 命令（可选，PM Agent 后台使用）

以下命令存在，但**用户应通过 Cursor 会话控制**。仅在用户明确要求 CLI 或 PM 需无人值守批量分派时使用：

| 命令 | 作用 |
|---|---|
| `npm run rd:new -- --name "..."` | 在 `projects/<slug>/` 初始化新项目 |
| `npm run rd:list` | 列出已注册项目 |
| `npm run rd:use -- --project <slug>` | 设置默认项目 |
| `npm run rd:intake -- --project <slug> --brief "..."` | 对指定项目接入需求 |
| `npm run rd:pipeline -- --project <slug> --execute` | 对指定项目跑流水线 |
| `npm run rd:status -- --project <slug>` | 查看指定项目状态 |
| `npm run rd:dashboard -- --project <slug>` | 生成指定项目看板 |

所有 `rd:*` 命令均支持：

- `--project <slug>` — 从框架根目录指定项目
- `--dir <path>` — 直接指定项目目录

若当前 Cursor 工作区打开的是 `projects/<slug>/`，可省略 `--project`。

## 项目初始化内容

`rd:new` 会创建：

1. `docs/02-product` ~ `docs/05-delivery` 下的 **模板文件**（从框架复制）
2. `.managed-rd/project.json` — 项目元数据
3. `.managed-rd/state.json` — 空状态机
4. `.managed-rd/examples/brief.md` — 示例 brief
5. `src/` — 空目录，供 engineering 阶段写入代码
6. 注册到 `projects-registry.json` 并设为 active

## 项目标识文件

`projects/<slug>/.managed-rd/project.json`:

```json
{
  "slug": "team-wiki",
  "name": "Team Wiki",
  "frameworkRoot": "../..",
  "createdAt": "2026-07-01T00:00:00.000Z"
}
```

## Hooks 行为

Hook 脚本会从 `process.cwd()` 向上查找含 `.managed-rd/project.json` 或 `state.json` 的目录，将日志写入 **该项目** 的 `.managed-rd/logs/`。

## 推荐工作流

### 方式 A：Cursor 会话（推荐）

在框架根目录或 `projects/<slug>/` 打开 Cursor，对项目经理说：

```text
你是托管研发项目经理 Agent，使用 managed-rd-orchestrator skill。
新建项目「团队 Wiki」，需求：……
请初始化并推进到交付，除非 needs_user 否则不要打断我。
```

项目经理会在会话中：初始化目录 → 分派各角色 skill → 跑评审门禁 → 更新 state。

### 方式 B：框架根目录 CLI 调度（可选）

适合 PM Agent 后台批量自动化，非用户默认路径：

```bash
npm run rd:new -- --name "CRM Lite"
npm run rd:use -- --project crm-lite
npm run rd:intake -- --project crm-lite --brief "..."
npm run rd:pipeline -- --project crm-lite --execute
```

### 方式 C：每项目独立 Cursor 工作区

1. 在会话中请 PM 新建项目，或打开已有 `projects/<slug>/`
2. 对该会话中的 PM 说：「继续当前项目下一阶段」
3. 无需 CLI

> 打开 `projects/<slug>/` 作为工作区时，PM 自动识别项目根。

外部路径项目可在会话中说明目录，由 PM 初始化（或使用 `rd:new --dir`，仅 PM 后台可选）。

## 与框架自举项目的区别

框架仓库根目录的 `docs/`、`.managed-rd/` 用于 **托管研发框架自身** 的 dogfooding。
新业务项目应使用 `projects/<slug>/`，避免与框架演进状态混淆。

## 后续扩展

- 将 orchestrator 发布为 `@org/managed-rd-cli` npm 包
- 项目模板可选 stack preset（web-app / api-only / data-pipeline）
- `rd:archive` 归档已完成项目
