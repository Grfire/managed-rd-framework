# 交付格式转换工具链

## 决策（G3 前必须确认）

| 选项 | 决策 |
|---|---|
| **主路径** | **Pandoc**（Markdown → docx/pdf），本地 CLI，可脚本化 |
| **Excel 大纲** | 保持 Markdown 表格模板 + 人工/半自动填充（`excel-export-outline-filled.md`） |
| **复杂版式 docx** | 人工终稿（Word/LibreOffice），SDK 只产出 filled outline |
| **CI 集成** | 可选：`npm run rd:export-delivery`（未来）调用 pandoc |

## 理由

1. 与「docs 为事实源」一致：所有交付从 `docs/` Markdown 派生。
2. Pandoc 跨平台、可复现、无需专用文档服务。
3. Excel 版式差异大，MVP 不强行自动转换。
4. LibreOffice headless 作为 **备选**（复杂模板），不作为默认依赖。

## 项目落地步骤

1. 交付组完成 `docs/05-delivery/*-filled.md` 大纲。
2. 本地安装 Pandoc：`brew install pandoc`（macOS）或 apt 包。
3. 手动导出（MVP）：

```bash
pandoc docs/05-delivery/delivery-checklist-filled.md -o delivery-checklist.docx
pandoc docs/05-delivery/delivery-checklist-filled.md -o delivery-checklist.pdf
```

4. 在 `delivery-checklist-filled.md` 勾选「Docx/PDF 已生成」并链接路径。

## 开放项（P3）

- `rd:export-delivery` CLI 封装 pandoc 调用
- 统一 CSS/reference.docx 模板
- 与 G8 交付门禁的结构化校验（文件存在 + 哈希记录）

## 关联

- REQ-021、REQ-024
- `docs/templates/delivery/delivery-checklist-template.md`
- `TASK-DEL-001` in `task-blueprint.ts`
