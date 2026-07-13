# 托管研发文档模板库

所有 **模板** 集中在此目录。业务项目的 `projects/<slug>/docs/` **只放实际产物**，不复制模板。

## 目录

| 子目录 | 用途 |
|---|---|
| `product/` | 需求、PRD、路线图、原型 |
| `architecture/` | 技术选型、中间件、架构设计、计划、甘特图 |
| `engineering/` | 详细设计、测试、Review、Bug、Release |
| `delivery/` | 交付清单与导出大纲 |

## 使用方式

- **Agent 写产物时**：读取对应模板，输出到 `projects/<slug>/docs/<phase>/` 下**无 `-template` 后缀**的文件。
- **用户浏览项目时**：只看 `projects/<slug>/docs/` 中的 `.md` 产物与 `g*-review-record.md`，不应看到模板。

## 产物路径约定

| 阶段 | 产物示例（项目内） |
|---|---|
| product | `docs/02-product/requirements-analysis.md`, `prd.md`, `roadmap.md` |
| architecture | `docs/03-architecture/tech-selection.md`, `middleware-selection.md`, `architecture-design.md` |
| engineering | `docs/04-engineering/api-design.md`, `test-report.md`, `bug-report.md` |
| delivery | `docs/05-delivery/delivery-checklist-filled.md` |

## 变更与 Bug 修复

见 `docs/00-governance/change-and-rework.md`。
