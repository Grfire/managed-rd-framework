# Release 计划模板

## Release 信息

- 版本号：
- Release 负责人：
- 发布时间：
- 状态：

## 变更范围

| 功能/修复 | 对应需求/Bug | 状态 | 备注 |
|---|---|---|---|

## 放行条件

- 计划内功能完成。
- 测试放行。
- Code Review 问题关闭。
- Docker 镜像构建成功。
- `docker-compose` 启动验证通过。
- Release Note 完成。

## 构建产物

| 产物 | 路径/镜像 | 版本 | 校验 |
|---|---|---|---|

## 部署步骤

```bash
docker compose pull
docker compose up -d
```

## 回滚步骤

## Release Note

## 发布后验证
