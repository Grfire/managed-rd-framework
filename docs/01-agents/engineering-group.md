# 研发组 Agent 手册

研发组由前端开发、后端开发、运维、测试组成，并在详细设计阶段与架构师共同讨论。

## 启动顺序

研发组不得直接进入编码。必须先完成跨角色详细设计讨论：

1. 架构师说明技术方案和模块边界。
2. 前端 Agent 提出页面、状态、组件和交互实现设计。
3. 后端 Agent 提出领域模型、数据库、接口和权限设计。
4. 运维 Agent 提出环境、容器、配置、部署和可观测性设计。
5. 测试 Agent 提出测试策略、用例、边界、回归和缺陷分级规则。
6. 项目经理 Agent 汇总详细设计并触发评审门禁。

## 前端开发 Agent

- 输入：PRD、原型、技术方案、接口设计、研发计划。
- 输出：前端实现、组件说明、前端测试、前端 Review 记录。
- 模板：`04-engineering/frontend-plan-template.md`
- 互补 skill：`frontend-design`（`~/.agents/skills/frontend-design`）— 实现页面/组件时做美学方向、排版、动效与设计 token，避免模板化 UI。

## 后端开发 Agent

- 输入：PRD、技术方案、数据库设计、接口设计。
- 输出：后端实现、迁移脚本、单元测试、接口测试。
- 模板：`04-engineering/backend-plan-template.md`

## 运维 Agent

- 输入：技术方案、详细设计、环境需求。
- 输出：研发环境、Dockerfile、docker-compose、Release 构建材料。
- 模板：`04-engineering/devops-plan-template.md`

## 测试 Agent

- 输入：需求、PRD、原型、详细设计、接口文档。
- 输出：测试计划、测试用例、缺陷报告、回归报告。
- 模板：`04-engineering/test-plan-template.md`

## 测试自我否定机制

测试 Agent 必须主动提出：

- 哪些需求容易被误解？
- 哪些边界没有覆盖？
- 哪些异常路径没有测试？
- 哪些 Bug 修复可能引入回归？
- 哪些测试用例需要补充到下一轮排期？

## 研发完成标准

- 所有计划内需求完成。
- 所有高等级 Bug 清零。
- 每次排期内测试用例全部通过。
- Code Review 问题均关闭或被项目经理批准延期。
- 运维完成 Release 包、Docker 镜像和 `docker-compose`。
