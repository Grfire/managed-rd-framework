import { writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

const ARTIFACT_README: Record<string, string> = {
  "02-product": `# 产品产物

模板在框架 \`docs/templates/product/\`。本目录只放已填写产物。

- raw-requirements.md, requirements-analysis.md, prd.md, roadmap.md, prototype-spec.md
- g1-review-record.md, g2-review-record.md
`,
  "03-architecture": `# 架构产物

模板在 \`docs/templates/architecture/\`。

- tech-selection.md, middleware-selection.md, infrastructure-topology.md
- architecture-design.md, diagram-index.md, development-plan.md, gantt.md
- g3-review-record.md, g4-review-record.md
`,
  "04-engineering": `# 研发产物

模板在 \`docs/templates/engineering/\`。

- 设计、测试报告、bug-report.md、change-impact-assessment.md
- g5–g8 review records

Bug/变更流程见 \`docs/00-governance/change-and-rework.md\`。
`,
  "05-delivery": `# 交付产物

模板在 \`docs/templates/delivery/\`。

- delivery-checklist-filled.md, *-export-outline-filled.md
`
};

function scaffoldArtifactDirs(projectRoot: string): void {
  for (const [phase, readme] of Object.entries(ARTIFACT_README)) {
    const dir = resolve(projectRoot, "docs", phase);
    mkdirSync(dir, { recursive: true });
    writeFileSync(resolve(dir, "README.md"), readme);
  }
}

export { scaffoldArtifactDirs, ARTIFACT_README };
