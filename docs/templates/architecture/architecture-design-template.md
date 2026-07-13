# 架构设计模板

## 概览

- 项目名称：
- 架构师：
- 技术选型版本：
- 状态：

## 架构目标

## 非目标

## 系统上下文

```mermaid
flowchart LR
  User[用户] --> App[系统]
  App --> External[外部服务]
```

## 模块划分

| 模块 | 职责 | 输入 | 输出 | 依赖 |
|---|---|---|---|---|

## 数据流

```mermaid
sequenceDiagram
  participant U as User
  participant F as Frontend
  participant B as Backend
  participant D as Database
  U->>F: 操作
  F->>B: API 请求
  B->>D: 读写数据
  D-->>B: 返回
  B-->>F: 响应
```

## 安全设计

## 性能与扩展性

## 可观测性

## 部署拓扑

## 风险与决策记录
