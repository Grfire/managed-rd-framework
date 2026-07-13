# Managed R&D Framework

Cursor 托管研发多智能体框架：SOP 链条、ReAct 证据门禁、模型分级、Skills/Rules/Hooks、可选 CLI Orchestrator。

## Quick start

```bash
npm install
npm run build
```

在 Cursor 中打开本目录，对项目经理 Agent 说：

```text
你是托管研发项目经理 Agent，使用 managed-rd-orchestrator skill。
新建项目「…」，需求：…
```

## Layout

```text
docs/              # 治理、模板、SOP（production-sop-chain.md）
.cursor/           # Rules、Skills、Hooks
src/managed-rd/    # CLI/SDK（npm run rd:*）
projects/          # 业务项目（本地创建，不纳入本仓库）
.managed-rd/       # 框架配置与注册表
```

## Docs

- SOP 链条：`docs/06-cursor-mvp/production-sop-chain.md`
- 安装与多项目：`docs/06-cursor-mvp/multi-project-workspace.md`
- 模型分级：`docs/06-cursor-mvp/model-tier-policy.md`
- ReAct 证据：`docs/00-governance/react-evidence-protocol.md`

## CLI（可选）

```bash
npm run rd:new -- --name "My Product"
npm run rd:status
```

SDK 执行模式需 `CURSOR_API_KEY`。
