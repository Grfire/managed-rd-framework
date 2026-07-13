# 甘特图模板

## Mermaid 甘特图

```mermaid
gantt
  title 项目研发排期
  dateFormat  YYYY-MM-DD
  section 产品
  需求分析           :p1, 2026-01-01, 3d
  PRD 与原型         :p2, after p1, 5d
  section 架构
  技术选型           :a1, after p2, 3d
  架构设计           :a2, after a1, 5d
  section 研发
  详细设计           :e0, after a2, 3d
  Sprint 1           :e1, after e0, 10d
  section 测试与交付
  回归测试           :t1, after e1, 4d
  Release            :r1, after t1, 2d
```

## 排期表

| 任务 | 开始 | 结束 | 持续时间 | 依赖 | 责任 Agent | 状态 |
|---|---|---|---|---|---|---|

## 更新规则

- 每次 Sprint 计划变更都必须同步更新甘特图。
- 延期原因必须记录到风险或变更日志。
- 关键路径任务不得无评审延期。
