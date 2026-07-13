# Excel 交付大纲

## 目标

将结构化过程数据导出为便于筛选、统计和验收的 Excel。

## Sheet 设计

| Sheet | 内容 |
|---|---|
| Requirements | 需求清单、优先级、状态、验收标准 |
| Features | 功能清单、版本、责任 Agent |
| Tasks | 研发任务、依赖、排期、状态 |
| APIs | 接口清单、路径、权限、状态 |
| TestCases | 测试用例、结果、覆盖需求 |
| Bugs | Bug 编号、等级、状态、修复版本 |
| Releases | Release 版本、产物、放行条件 |

## 字段规范

- 编号字段必须唯一。
- 状态字段使用框架定义的枚举。
- 日期使用 `YYYY-MM-DD`。
- 责任方使用 Agent 名称。
