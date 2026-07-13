# 架构图索引模板

## 图表清单

| 图表编号 | 名称 | 类型 | 文件路径 | 说明 | 状态 |
|---|---|---|---|---|---|
| DIA-001 | 系统上下文图 | context |  |  | draft |
| DIA-002 | 模块架构图 | component |  |  | draft |
| DIA-003 | 数据流图 | data-flow |  |  | draft |
| DIA-004 | 部署拓扑图 | deployment |  |  | draft |
| DIA-005 | 时序图 | sequence |  |  | draft |

## 服务组件注册（arch-view）

供 `arch-view` skill 与架构可视化使用，替代多仓库 `catalog-info.yaml`。适配规则见 `docs/06-cursor-mvp/arch-view-managed-rd-adaptation.md`。

| 组件 ID | 名称 | 类型 | 域 | 依赖 | 路由/事件 | 负责人 |
|---|---|---|---|---|---|---|
|  |  | gateway / service / worker / database / cache / storage / frontend |  | 逗号分隔组件 ID | 如 `/api/*` → api；或 `topic:order.placed` |  |

类型说明：

- `gateway` — API 网关、Nginx 入口
- `service` — 业务服务/API
- `worker` — 异步消费者
- `database` / `cache` / `storage` — 持久化与中间件
- `frontend` — Web 客户端或静态站点

## Mermaid 示例

```mermaid
flowchart TD
  A[客户端] --> B[API 服务]
  B --> C[(数据库)]
```

## 图表验收标准

- 每张图有明确用途。
- 图中组件名称与架构设计一致。
- 关键数据流、部署关系和依赖关系可读。
- 每张图都能追踪到对应设计章节。
