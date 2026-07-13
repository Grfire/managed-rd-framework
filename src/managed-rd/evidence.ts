import { existsSync, readFileSync } from "node:fs";
import { projectPath } from "./paths.js";
import type { GateReviewResult, ManagedTask, PhaseGateDefinition, ProjectPhase } from "./types.js";
import { gateRequiresProductEvidence } from "./model-tier.js";

export interface ReactEvidenceAct {
  command: string;
  exit_code: number;
  summary: string;
}

export interface ReactEvidenceReason {
  verdict: "pass" | "fail" | "partial";
  gaps: string[];
  blockers: string[];
}

export interface ReactEvidencePayload {
  observe?: string[];
  act?: ReactEvidenceAct[];
  reason?: ReactEvidenceReason;
  traceability?: {
    requirements_covered?: string[];
    requirements_missing?: string[];
  };
}

export interface TaskEvidenceDocument {
  task_id?: string;
  schema?: string;
  react_evidence?: ReactEvidencePayload;
}

function readJsonFile(path: string): unknown | undefined {
  const absolute = projectPath(path);
  if (!existsSync(absolute)) return undefined;
  try {
    return JSON.parse(readFileSync(absolute, "utf8")) as unknown;
  } catch {
    return undefined;
  }
}

function asEvidenceDoc(raw: unknown): TaskEvidenceDocument | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  return raw as TaskEvidenceDocument;
}

function validateReactEvidence(payload: ReactEvidencePayload | undefined, requireAct: boolean): string[] {
  const issues: string[] = [];
  if (!payload) {
    issues.push("react_evidence missing");
    return issues;
  }

  if (!payload.observe?.length) {
    issues.push("react_evidence.observe is empty");
  }

  if (requireAct && !payload.act?.length) {
    issues.push("react_evidence.act is empty");
  }

  for (const step of payload.act ?? []) {
    if (typeof step.exit_code !== "number") {
      issues.push(`act command missing exit_code: ${step.command ?? "unknown"}`);
    } else if (step.exit_code !== 0) {
      issues.push(`act failed (exit ${step.exit_code}): ${step.command}`);
    }
  }

  const verdict = payload.reason?.verdict;
  if (!verdict) {
    issues.push("react_evidence.reason.verdict missing");
  } else if (verdict === "fail") {
    issues.push("react_evidence.reason.verdict is fail");
  } else if (verdict === "partial") {
    issues.push("react_evidence.reason.verdict is partial");
  }

  const missing = payload.traceability?.requirements_missing ?? [];
  if (missing.length > 0) {
    issues.push(`requirements_missing: ${missing.join(", ")}`);
  }

  return issues;
}

function collectReactArtifacts(tasks: ManagedTask[]): string[] {
  return [...new Set(tasks.map((t) => t.reactArtifact).filter((p): p is string => Boolean(p)))];
}

function productEvidencePaths(phase: ProjectPhase): string[] {
  if (!gateRequiresProductEvidence(phase)) return [];
  return [
    "docs/04-engineering/product-test-evidence.md",
    "docs/04-engineering/product-test-evidence-m2.4.md"
  ];
}

function fileHasProductTestPass(path: string): boolean {
  const absolute = projectPath(path);
  if (!existsSync(absolute)) return false;
  const text = readFileSync(absolute, "utf8");
  if (!/##\s*Reason/i.test(text)) return false;
  if (/ready_for_release/i.test(text)) return true;
  if (/P0.*3\/3\s*pass/i.test(text)) return true;
  if (/verdict.*\*\*ready_for_release\*\*/i.test(text)) return true;
  return /### Verdict[\s\S]*ready_for_release/i.test(text);
}

export function runEvidenceGateReview(
  gate: PhaseGateDefinition,
  phaseTasks: ManagedTask[]
): Pick<GateReviewResult, "verdict" | "rationale" | "conditions"> {
  const artifactPaths = collectReactArtifacts(phaseTasks);
  const issues: string[] = [];
  const requireAct = gate.phase === "engineering" || gate.phase === "testing";

  for (const path of artifactPaths) {
    if (!existsSync(projectPath(path))) {
      issues.push(`Missing react artifact: ${path}`);
      continue;
    }

    const doc = asEvidenceDoc(readJsonFile(path));
    if (!doc) {
      if (path.endsWith(".json")) {
        issues.push(`Invalid JSON react artifact: ${path}`);
      }
      continue;
    }

    issues.push(...validateReactEvidence(doc.react_evidence, requireAct));
  }

  if (gateRequiresProductEvidence(gate.phase)) {
    const productPaths = productEvidencePaths(gate.phase);
    const found = productPaths.filter((p) => existsSync(projectPath(p)));
    if (found.length === 0) {
      issues.push(`Missing product test evidence (one of: ${productPaths.join(", ")})`);
    } else if (!found.some((p) => fileHasProductTestPass(p))) {
      issues.push("Product test evidence does not show ready_for_release or P0 pass");
    }
  }

  if (issues.length === 0) {
    return {
      verdict: "approved",
      rationale: `ReAct evidence checks passed for gate ${gate.id}.`
    };
  }

  return {
    verdict: "rejected",
    rationale: `ReAct evidence failed for gate ${gate.id}: ${issues.join("; ")}`,
    conditions: issues
  };
}
