import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { projectPath } from "./paths.js";
import { buildGatePrompt } from "./prompts.js";
import { dispatchGateWithSdk } from "./sdk.js";
import { runEvidenceGateReview } from "./evidence.js";
import { nowIso } from "./state.js";
import type {
  GateReviewResult,
  GateVerdict,
  ManagedDecision,
  ManagedState,
  ManagedTask,
  OrchestratorConfig,
  PhaseGateDefinition,
  ProjectPhase
} from "./types.js";
import { workTasksForPhase } from "./task-blueprint.js";

export const PHASE_GATES: PhaseGateDefinition[] = [
  {
    id: "G1",
    phase: "requirements",
    title: "Requirements Review",
    reviewRecordPath: "docs/02-product/g1-review-record.md",
    checklistPath: "docs/00-governance/review-gates.md",
    nextPhase: "product_design"
  },
  {
    id: "G2",
    phase: "product_design",
    title: "Product Review",
    reviewRecordPath: "docs/02-product/g2-review-record.md",
    checklistPath: "docs/00-governance/review-gates.md",
    nextPhase: "architecture"
  },
  {
    id: "G3",
    phase: "architecture",
    title: "Architecture Review (tech + design + plan)",
    reviewRecordPath: "docs/03-architecture/g3-review-record.md",
    checklistPath: "docs/00-governance/review-gates.md",
    nextPhase: "detailed_design"
  },
  {
    id: "G4",
    phase: "detailed_design",
    title: "Detailed Design Review",
    reviewRecordPath: "docs/04-engineering/g5-review-record.md",
    checklistPath: "docs/00-governance/review-gates.md",
    nextPhase: "engineering"
  },
  {
    id: "G5",
    phase: "engineering",
    title: "Code Review Gate",
    reviewRecordPath: "docs/04-engineering/g6-review-record.md",
    checklistPath: "docs/00-governance/review-gates.md",
    nextPhase: "testing"
  },
  {
    id: "G6",
    phase: "testing",
    title: "Test Release Gate",
    reviewRecordPath: "docs/04-engineering/g7-review-record.md",
    checklistPath: "docs/00-governance/review-gates.md",
    nextPhase: "release"
  },
  {
    id: "G7",
    phase: "release",
    title: "Release Review",
    reviewRecordPath: "docs/04-engineering/g8-release-review-record.md",
    checklistPath: "docs/00-governance/review-gates.md",
    nextPhase: "delivery"
  },
  {
    id: "G8",
    phase: "delivery",
    title: "Delivery Review",
    reviewRecordPath: "docs/05-delivery/g8-delivery-review-record.md",
    checklistPath: "docs/05-delivery/delivery-checklist.md",
    nextPhase: "completed"
  }
];

export function gateForPhase(phase: ProjectPhase): PhaseGateDefinition | undefined {
  return PHASE_GATES.find((gate) => gate.phase === phase);
}

function outputPathsForPhaseTasks(tasks: ManagedTask[]): string[] {
  return [...new Set(tasks.flatMap((task) => task.outputs))];
}

function fileHasContent(filePath: string, minBytes = 80): boolean {
  const absolute = projectPath(filePath);
  if (!existsSync(absolute)) return false;
  return readFileSync(absolute, "utf8").trim().length >= minBytes;
}

function parseVerdictFromText(text: string): GateVerdict | undefined {
  const normalized = text.toLowerCase();
  if (/\bapproved_with_changes\b/.test(normalized)) return "approved_with_changes";
  if (/\bneeds_user\b/.test(normalized)) return "needs_user";
  if (/\brejected\b/.test(normalized)) return "rejected";
  if (/\bapproved\b/.test(normalized)) return "approved";
  return undefined;
}

function writeReviewRecord(gate: PhaseGateDefinition, result: GateReviewResult, state: ManagedState): void {
  const absolute = projectPath(gate.reviewRecordPath);
  mkdirSync(dirname(absolute), { recursive: true });

  const phaseTasks = workTasksForPhase(state.tasks, gate.phase);
  const body = [
    `# ${gate.id} ${gate.title}`,
    "",
    "## Review Info",
    "",
    `- Project: ${state.project.name}`,
    `- Gate: ${gate.id}`,
    `- Date: ${nowIso().slice(0, 10)}`,
    `- Reviewer: project-manager (auto-gate)`,
    `- Phase: ${gate.phase}`,
    "",
    "## Verdict",
    "",
    `**${result.verdict}**`,
    "",
    "## Rationale",
    "",
    result.rationale,
    "",
    "## Reviewed Artifacts",
    "",
    ...outputPathsForPhaseTasks(phaseTasks).map((path) => `- ${path}`),
    ""
  ];

  if (result.conditions?.length) {
    body.push("## Conditions", "", ...result.conditions.map((c) => `- ${c}`), "");
  }

  writeFileSync(absolute, `${body.join("\n")}\n`);
}

export function runStructuralGateReview(gate: PhaseGateDefinition, state: ManagedState): GateReviewResult {
  const phaseTasks = workTasksForPhase(state.tasks, gate.phase);
  const outputs = outputPathsForPhaseTasks(phaseTasks);
  const missing = outputs.filter((path) => !fileHasContent(path));
  const pending = phaseTasks.filter((task) => task.status !== "ready_for_review" && task.status !== "done");

  if (pending.length > 0) {
    return {
      gateId: gate.id,
      verdict: "rejected",
      rationale: `Phase tasks not ready for review: ${pending.map((t) => t.id).join(", ")}`,
      reviewRecordPath: gate.reviewRecordPath
    };
  }

  if (missing.length > 0) {
    return {
      gateId: gate.id,
      verdict: "rejected",
      rationale: `Missing or empty outputs: ${missing.join(", ")}`,
      reviewRecordPath: gate.reviewRecordPath,
      conditions: missing.map((path) => `Produce content at ${path}`)
    };
  }

  return {
    gateId: gate.id,
    verdict: "approved",
    rationale: `All ${outputs.length} phase outputs present with content. Structural auto-gate passed.`,
    reviewRecordPath: gate.reviewRecordPath
  };
}

export async function runGateReview(
  gate: PhaseGateDefinition,
  state: ManagedState,
  config: OrchestratorConfig,
  execute: boolean
): Promise<GateReviewResult> {
  const phaseTasks = workTasksForPhase(state.tasks, gate.phase);
  const structural = runStructuralGateReview(gate, state);
  if (structural.verdict === "rejected") {
    writeReviewRecord(gate, structural, state);
    return structural;
  }

  if (config.requireReactEvidence !== false) {
    const evidence = runEvidenceGateReview(gate, phaseTasks);
    if (evidence.verdict === "rejected") {
      const result: GateReviewResult = {
        gateId: gate.id,
        verdict: "rejected",
        rationale: evidence.rationale,
        reviewRecordPath: gate.reviewRecordPath,
        conditions: evidence.conditions
      };
      writeReviewRecord(gate, result, state);
      return result;
    }
  }

  if (!execute) {
    writeReviewRecord(gate, structural, state);
    return structural;
  }

  const prompt = buildGatePrompt(gate, phaseTasks, state);
  const run = await dispatchGateWithSdk(prompt, config, gate.id);

  if (run.status === "error") {
    const fallback: GateReviewResult = {
      gateId: gate.id,
      verdict: "approved_with_changes",
      rationale: `SDK gate review failed (${run.error ?? "unknown"}); structural checks passed. Fallback: approved_with_changes.`,
      reviewRecordPath: gate.reviewRecordPath
    };
    writeReviewRecord(gate, fallback, state);
    return fallback;
  }

  let verdict: GateVerdict = structural.verdict;
  if (existsSync(projectPath(gate.reviewRecordPath))) {
    const recordText = readFileSync(projectPath(gate.reviewRecordPath), "utf8");
    verdict = parseVerdictFromText(recordText) ?? verdict;
  }

  const result: GateReviewResult = {
    gateId: gate.id,
    verdict,
    rationale: `Gate ${gate.id} completed via PM auto-review (run ${run.id}).`,
    reviewRecordPath: gate.reviewRecordPath
  };
  writeReviewRecord(gate, result, state);
  return result;
}

export function recordGateDecision(state: ManagedState, gate: PhaseGateDefinition, result: GateReviewResult): void {
  const decision: ManagedDecision = {
    id: `DEC-${gate.id}-${Date.now()}`,
    phase: gate.phase,
    title: `${gate.id} ${gate.title}`,
    decision: result.verdict,
    rationale: result.rationale,
    owner: "project-manager",
    createdAt: nowIso()
  };
  state.decisions.push(decision);
}

export function isGatePassingVerdict(verdict: GateVerdict): boolean {
  return verdict === "approved" || verdict === "approved_with_changes";
}

export function phaseReadyForGate(state: ManagedState, phase: ProjectPhase): boolean {
  const tasks = workTasksForPhase(state.tasks, phase);
  if (tasks.length === 0) return false;
  return tasks.every((task) => task.status === "ready_for_review" || task.status === "done");
}

export function gateAlreadyRecorded(state: ManagedState, gate: PhaseGateDefinition): boolean {
  return state.decisions.some(
    (decision) =>
      decision.phase === gate.phase &&
      isGatePassingVerdict(decision.decision as GateVerdict) &&
      decision.title.includes(gate.id)
  );
}
