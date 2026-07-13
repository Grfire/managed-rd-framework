import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, describe, it } from "node:test";
import {
  DEFAULT_DELIVERY_SOURCES,
  exportDelivery,
  saveExportManifest,
  validateDeliveryExports,
  type DeliveryExportManifest
} from "./export-delivery.js";
import { setProjectRoot } from "./paths.js";

const PLACEHOLDER =
  "# Delivery checklist filled\n\n" + "x".repeat(80) + "\n\n## Exports\n\n- docx: pending\n- pdf: pending\n";

describe("export-delivery", () => {
  let root = "";

  after(() => {
    setProjectRoot(process.cwd());
  });

  it("dry-run lists planned exports from filled markdown sources", () => {
    root = mkdtempSync(join(tmpdir(), "rd-export-"));
    setProjectRoot(root);

    for (const source of DEFAULT_DELIVERY_SOURCES) {
      const absolute = join(root, source.source);
      mkdirSync(join(absolute, ".."), { recursive: true });
      writeFileSync(absolute, PLACEHOLDER);
    }

    const result = exportDelivery({ dryRun: true, formats: ["docx"] });
    assert.ok(result.exported.length >= 3);
    assert.equal(result.skipped.length, 0);
  });

  it("validateDeliveryExports checks manifest hashes and required formats", () => {
    root = mkdtempSync(join(tmpdir(), "rd-export-val-"));
    setProjectRoot(root);

    const outDir = "docs/05-delivery/exports";
    const docxRel = `${outDir}/delivery-checklist.docx`;
    const pdfRel = `${outDir}/delivery-checklist.pdf`;
    const docxAbs = join(root, docxRel);
    const pdfAbs = join(root, pdfRel);
    mkdirSync(join(docxAbs, ".."), { recursive: true });

    const docxBody = Buffer.alloc(120, 0x41);
    const pdfBody = Buffer.alloc(120, 0x42);
    writeFileSync(docxAbs, docxBody);
    writeFileSync(pdfAbs, pdfBody);

    const manifest: DeliveryExportManifest = {
      exportedAt: new Date().toISOString(),
      outDir,
      files: [
        {
          source: "docs/05-delivery/delivery-checklist-filled.md",
          format: "docx",
          path: docxRel,
          sha256: createHash("sha256").update(docxBody).digest("hex"),
          bytes: docxBody.length
        },
        {
          source: "docs/05-delivery/delivery-checklist-filled.md",
          format: "pdf",
          path: pdfRel,
          sha256: createHash("sha256").update(pdfBody).digest("hex"),
          bytes: pdfBody.length
        }
      ]
    };

    saveExportManifest(manifest);
    const validation = validateDeliveryExports(manifest);
    assert.equal(validation.ok, true);
    assert.equal(validation.issues.length, 0);
  });

  it("flags missing manifest for G8 delivery gate", () => {
    root = mkdtempSync(join(tmpdir(), "rd-export-miss-"));
    setProjectRoot(root);

    const validation = validateDeliveryExports();
    assert.equal(validation.ok, false);
    assert.ok(validation.issues.some((i) => i.includes("delivery-export-manifest")));
  });
});
