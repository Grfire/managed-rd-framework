# 交付格式转换工具链

## 决策（G3 前必须确认）

| 选项 | 决策 |
|---|---|
| **主路径** | **Pandoc**（Markdown → docx/pdf），本地 CLI，可脚本化 |
| **Excel 大纲** | 保持 Markdown 表格模板 + 人工/半自动填充（`excel-export-outline-filled.md`） |
| **复杂版式 docx** | 人工终稿（Word/LibreOffice），SDK 只产出 filled outline |
| **CI 集成** | `npm run rd:export-delivery` 调用 Pandoc 并写入 manifest |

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

4. 自动化导出（P3）：

```bash
npm run rd:export-delivery -- --project <slug>
# 仅 docx：--format docx
# 校验源文件、不调用 pandoc：--dry-run
```

输出目录：`docs/05-delivery/exports/`  
清单：`.managed-rd/delivery-export-manifest.json`（含 SHA-256）

5. 在 `delivery-checklist-filled.md` 勾选「Docx/PDF 已生成」并链接路径。

## 已实现（P3）

- `rd:export-delivery` CLI 封装 pandoc 调用
- G8 delivery 门禁校验 manifest + 导出文件存在与哈希
- Dashboard `--watch` 监听 `state.json` 与 logs 自动刷新

## 开放项

- 统一 CSS/reference.docx 模板
- LibreOffice headless 备选（复杂版式）

## 关联

- REQ-021、REQ-024
- `docs/templates/delivery/delivery-checklist-template.md`
- `TASK-DEL-001` in `task-blueprint.ts`
