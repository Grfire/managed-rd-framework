# G-D4 状态看板

## 目标

基于 `.managed-rd/state.json` 与 `.managed-rd/logs/*.jsonl` 生成只读 HTML 状态看板，供项目经理 Agent 和用户查看项目进度。

## 已实现

```bash
npm run rd:dashboard
```

输出：`.managed-rd/dashboard/index.html`

## 看板内容

| 区块 | 数据源 |
|---|---|
| Lifecycle Phase | `state.project.phase` |
| Summary | tasks / runs / artifacts / risks / decisions 计数 |
| Review Gates | G1–G8 状态摘要 |
| Tasks | `state.tasks[]` |
| Runs | `state.runs[]`（含 agentId、runId、error） |
| Hook Audit Logs | `.managed-rd/logs/*.jsonl` 事件计数 |

## 刷新方式

一次性生成：

```bash
npm run rd:status
npm run rd:dashboard
```

监听 `state.json` 与 `.managed-rd/logs/` 自动刷新（P3）：

```bash
npm run rd:dashboard -- --watch
```

在浏览器中打开：

```text
file:///.../ai_code/.managed-rd/dashboard/index.html
```

或在 Cursor 中直接打开该文件。

## 后续扩展

- ~~自动监听 `state.json` 变更并刷新~~（`--watch` 已实现）
- 接入 Canvas 做交互式甘特图与架构图
- Web 服务化（Express / 静态托管）
- 从 Orchestrator `run` 完成后自动触发 dashboard 生成
