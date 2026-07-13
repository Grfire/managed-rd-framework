import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, describe, it } from "node:test";
import { saveExportManifest, type DeliveryExportManifest } from "./export-delivery.js";
import { runPipeline } from "./pipeline.js";
import { setProjectRoot } from "./paths.js";
import { defaultConfig } from "./state.js";
import { buildPipelineTaskGraph } from "./task-blueprint.js";
import type { ManagedState } from "./types.js";

const PLACEHOLDER_MD =
  "# Placeholder artifact\n\n" + "x".repeat(80) + "\n\nIncludes REQ-001 for traceability.\n";

function writePlaceholderMd(root: string, relPath: string): void {
  const absolute = join(root, relPath);
  mkdirSync(join(absolute, ".."), { recursive: true });
  writeFileSync(absolute, PLACEHOLDER_MD);
}

function writeReactEvidenceJson(root: string, relPath: string, taskId: string): void {
  const absolute = join(root, relPath);
  mkdirSync(join(absolute, ".."), { recursive: true });
  writeFileSync(
    absolute,
    `${JSON.stringify(
      {
        task_id: taskId,
        schema: "task-response-v2",
        react_evidence: {
          observe: ["E2E placeholder observation"],
          act: [{ command: "npm test", exit_code: 0, summary: "pass" }],
          reason: { verdict: "pass", gaps: [], blockers: [] },
          traceability: { requirements_covered: ["REQ-001"], requirements_missing: [] }
        }
      },
      null,
      2
    )}\n`
  );
}

function writeProductTestEvidence(root: string): void {
  const relPath = "docs/04-engineering/product-test-evidence.json";
  const absolute = join(root, relPath);
  mkdirSync(join(absolute, ".."), { recursive: true });
  writeFileSync(
    absolute,
    `${JSON.stringify(
      {
        schema: "product-test-v1",
        gate_id: "G7",
        verdict: "ready_for_release",
        cases: [{ id: "P0-1", priority: "P0", verdict: "pass", req_id: "REQ-001" }],
        reason: { p0_passed: 1, p0_total: 1, s0_s1_open: 0, blockers: [] }
      },
      null,
      2
    )}\n`
  );
}

function scaffoldPipelineOutputs(root: string, state: ManagedState): void {
  const outputPaths = new Set<string>();
  for (const task of state.tasks) {
    for (const output of task.outputs) {
      outputPaths.add(output);
    }
    if (task.reactArtifact) {
      if (task.reactArtifact.endsWith(".json")) {
        writeReactEvidenceJson(root, task.reactArtifact, task.id);
      } else {
        writePlaceholderMd(root, task.reactArtifact);
      }
    }
  }

  for (const path of outputPaths) {
    if (path.endsWith(".json")) {
      writeReactEvidenceJson(root, path, "e2e-scaffold");
    } else if (path.endsWith(".yml") || path.endsWith(".yaml")) {
      const absolute = join(root, path);
      mkdirSync(join(absolute, ".."), { recursive: true });
      writeFileSync(
        absolute,
        ["services:", "  app:", "    image: placeholder", "# padding for structural gate", "x".repeat(80)].join("\n") +
          "\n"
      );
    } else {
      writePlaceholderMd(root, path);
    }
  }

  writeProductTestEvidence(root);
}

function scaffoldDeliveryExports(root: string): void {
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
}

function buildE2EState(): { root: string; state: ManagedState } {
  const root = mkdtempSync(join(tmpdir(), "managed-rd-e2e-"));
  setProjectRoot(root);

  mkdirSync(join(root, ".managed-rd"), { recursive: true });
  mkdirSync(join(root, "src"), { recursive: true });

  const createdAt = new Date().toISOString();
  const tasks = buildPipelineTaskGraph({ projectName: "E2E Test", brief: "Simple todo app" }, createdAt);

  const state: ManagedState = {
    schemaVersion: 2,
    project: {
      name: "E2E Test",
      phase: "requirements",
      version: "0.1.0",
      updatedAt: createdAt
    },
    tasks,
    artifacts: [],
    runs: [],
    risks: [],
    decisions: [],
    iterations: [],
    gateStatus: {},
    pipeline: { status: "idle", brief: "Simple todo app", iterationCount: 0 }
  };

  scaffoldPipelineOutputs(root, state);
  scaffoldDeliveryExports(root);
  return { root, state };
}

describe("pipeline e2e", () => {
  const contexts: string[] = [];

  after(() => {
    setProjectRoot(process.cwd());
  });

  it("dry-run pipeline reaches completed with full 20-task DAG", async () => {
    const { root, state } = buildE2EState();
    contexts.push(root);

    const config = {
      ...defaultConfig,
      statePath: ".managed-rd/state.json",
      requireReactEvidence: true,
      pipelineMaxIterations: 200
    };

    await runPipeline(state, config, { execute: false });

    assert.equal(state.project.phase, "completed");
    assert.equal(state.pipeline?.status, "completed");
    assert.ok(state.tasks.length >= 20);
    assert.ok(state.tasks.every((t) => t.status === "done" || t.status === "cancelled"));
    assert.ok(state.decisions.length >= 8, "expected G1–G8 gate decisions");
  });
});
