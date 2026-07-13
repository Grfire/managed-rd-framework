# Cursor Hooks 设计

## 目标

使用 Hooks 为多 Agent 执行增加审计、门禁和自动后续动作。

## 推荐 Hooks

| Hook | 触发点 | 作用 |
|---|---|---|
| `subagentStart` | 子 Agent 启动 | 校验任务是否包含 WWH、输入、输出、验收标准 |
| `subagentStop` | 子 Agent 完成 | 记录任务结果，必要时触发评审或返工 |
| `beforeShellExecution` | Shell 执行前 | 仅阻止破坏性命令（如 `rm -rf /`），其余放行并审计 |
| `afterShellExecution` | Shell 执行后 | 记录测试、构建、部署结果 |
| `afterFileEdit` | 文件编辑后 | 检查是否更新对应文档或状态 |
| `stop` | 主 Agent 停止 | 输出阶段总结和未完成任务 |

## 已实现 Hooks

| Event | Script | Behavior | Safety |
|---|---|---|---|
| `subagentStart` | `.cursor/hooks/validate-subagent-task.js` | 对托管研发子 Agent 任务检查 WWH、输入、输出、验收标准；工程/测试任务建议含 `model_tier` 与 `react_artifact` | 缺失关键字段时 ask，解析失败时 allow |
| `subagentStop` | `.cursor/hooks/record-subagent-result.js` | 记录子 Agent 结束；`ready_for_review` 时检查 `react_evidence` 并提醒门禁 | fail open |
| `beforeShellExecution` | `.cursor/hooks/guard-shell-command.js` | 阻止破坏性/敏感读取命令；支持 allowlist；解析失败 **fail-closed** | **fail closed** |
| `afterFileEdit` | `.cursor/hooks/guard-sensitive-path.js` | 编辑 `.env`/凭证路径时警告 | fail open |
| `afterShellExecution` | `.cursor/hooks/record-command-result.js` | 记录命令结果；验证类命令额外写入 `verification-evidence.jsonl` | fail open |
| `afterFileEdit` | `.cursor/hooks/check-artifact-consistency.js` | 记录文档、规则、技能、Hook 编辑，并提醒同步相关源文档 | fail open |
| `stop` | `.cursor/hooks/session-summary.js` | 记录会话停止，并提醒总结产物和门禁 | fail open |

## Hook 行为原则

- 能审计的先审计，不要过早阻断。
- 对高风险操作 fail closed。
- 对文档缺失、状态缺失、危险命令进行拦截。
- 所有 Hook 输出必须结构化，便于后续状态机读取。
- Hook 脚本使用 Node.js，不依赖 `jq`。
- 运行日志写入 `.managed-rd/logs/*.jsonl`，供后续 SDK Orchestrator 或看板读取。

## D 阶段落地位置

```text
.cursor/hooks.json
.cursor/hooks/
  lib/hook-utils.js
  validate-subagent-task.js
  record-subagent-result.js
  guard-shell-command.js
  record-command-result.js
  check-artifact-consistency.js
  session-summary.js
```

## 日志文件

```text
.managed-rd/logs/
  subagent-start.jsonl
  subagent-stop.jsonl
  shell-guard.jsonl
  sensitive-path.jsonl
  shell-results.jsonl
  file-edits.jsonl
  session-stop.jsonl
  verification-evidence.jsonl
```
