# arch-view 托管研发适配说明

`arch-view`（`~/.agents/skills/arch-view`）默认面向多仓库 + `catalog-info.yaml`。托管研发项目是**单仓库单项目**，元数据集中在 `docs/03-architecture/`。本文定义适配规则，供架构师 Agent 与 `arch-view` skill 共同遵循。

## 元数据映射

| arch-view 原始来源 | 托管研发替代来源 |
|---|---|
| `repos/<name>/catalog-info.yaml` | `docs/03-architecture/diagram-index.md` → **服务组件注册** |
| 多仓库并行扫描 | 单项目 `docs/03-architecture/*.md` |
| `dependsOn` | 组件注册表「依赖」列 |
| `spec.type` (gateway/service/worker/database/cache) | 组件注册表「类型」列 |
| Gateway `routes` | 组件注册表「路由/事件」列 + `architecture-design.md` / `infrastructure-topology.md` |
| Event producers/consumers | `middleware-selection.md` 或组件注册表「路由/事件」列 |

## 工作流（单项目）

### Phase 1 — 发现元数据

按优先级读取：

1. `docs/03-architecture/diagram-index.md`（**服务组件注册** 为主数据源）
2. `docs/03-architecture/architecture-design.md`（Mermaid 图、模块表）
3. `docs/03-architecture/infrastructure-topology.md`（部署节点与边）
4. `docs/03-architecture/middleware-selection.md`（队列、缓存、网关）

**不要**扫描 `docs/templates/`。无 `catalog-info.yaml` 时也不报错，改用上述产物。

### Phase 2 — 聚合模型

将组件注册表与 Mermaid 图合并为 arch-view 聚合结构：

```yaml
components:        # id -> { name, type, domain, owner }
dependencies:      # (from, to) 来自「依赖」列
gateways:          # type=gateway 的组件
routes:            # 网关路由，如 /api/* -> api
events:
  producers:       # service -> topic
  consumers:       # topic -> service
diagrams:          # DIA-* 编号 -> 文件路径（来自图表清单）
```

### Phase 3 — 生成视图

沿用 arch-view 的视图类型，输出写入 `diagram-index.md` 或单独章节：

| 视图 | 触发语 | 输出 |
|---|---|---|
| 服务依赖图 | dependency graph | Mermaid `graph TD` |
| 请求流 | request flows | Mermaid `flowchart LR` |
| 事件拓扑 | event topology | Mermaid `graph LR` |
| 域分组 | group by domain | Markdown 表格 |
| 全量架构 | architecture view | 上述组合 |

### Phase 4 — 回写

- 新图登记到 `diagram-index.md` **图表清单**（分配 DIA-* 编号）。
- 组件变更时同步 **服务组件注册** 与 `architecture-design.md` 模块表。

## 组件注册表格式

模板见 `docs/templates/architecture/diagram-index-template.md` § 服务组件注册。

必填列：`组件 ID`、`名称`、`类型`、`域`、`依赖`。

类型枚举：`gateway` | `service` | `worker` | `database` | `cache` | `storage` | `frontend` | `library`

## 委派示例

```text
Act as architect using architecture-design and arch-view skills.
Project: projects/<slug>/
Task: Generate service dependency graph from diagram-index component registry.
Input: docs/03-architecture/diagram-index.md, architecture-design.md
Output: Update diagram-index with DIA-* entry and embedded Mermaid
Follow: docs/06-cursor-mvp/arch-view-managed-rd-adaptation.md
```

## 参考实现

- 示例项目：`projects/opdoc-generator/docs/03-architecture/diagram-index.md`（含完整组件注册）
