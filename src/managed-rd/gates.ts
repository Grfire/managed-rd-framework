import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import {
  allReviewRecordPaths,
  gateForPhase,
  PHASE_GATES,
  type GateRegistryEntry
} from "./gate-registry.js";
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
  ProjectPhase
} from "./types.js";
import { validateDeliveryExports } from "./export-delivery.js";
import { isActivePassingDecision } from "./rework.js";
import { workTasksForPhase } from "./task-blueprint.js";

export { gateForPhase, PHASE_GATES };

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

function writeReviewRecord(gate: GateRegistryEntry, result: GateReviewResult, state: ManagedState): void {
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
    `- Doc gates covered: ${gate.coversDocGates.join(", ")}`,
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

export function runStructuralGateReview(gate: GateRegistryEntry, state: ManagedState): GateReviewResult {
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

  if (gate.phase === "delivery") {
    const exportCheck = validateDeliveryExports();
    if (!exportCheck.ok) {
      return {
        gateId: gate.id,
        verdict: "rejected",
        rationale: `Delivery export validation failed: ${exportCheck.issues.join("; ")}`,
        reviewRecordPath: gate.reviewRecordPath,
        conditions: exportCheck.issues
      };
    }
  }

  return {
    gateId: gate.id,
    verdict: "approved",
    rationale: `All ${outputs.length} phase outputs present with content. Structural auto-gate passed.`,
    reviewRecordPath: gate.reviewRecordPath
  };
}

export async function runGateReview(
  gate: GateRegistryEntry,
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
    const blocked: GateReviewResult = {
      gateId: gate.id,
      verdict: "needs_user",
      rationale: `SDK gate review failed (${run.error ?? "unknown"}). Structural checks passed but automated review is unavailable — manual PM review required (fail-closed).`,
      reviewRecordPath: gate.reviewRecordPath,
      conditions: ["Re-run gate after fixing SDK/API access, or record manual verdict in the review record."]
    };
    writeReviewRecord(gate, blocked, state);
    return blocked;
  }

  let verdict: GateVerdict = structural.verdict;
  for (const recordPath of allReviewRecordPaths(gate)) {
    if (!existsSync(projectPath(recordPath))) continue;
    const recordText = readFileSync(projectPath(recordPath), "utf8");
    verdict = parseVerdictFromText(recordText) ?? verdict;
    break;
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

export function recordGateDecision(state: ManagedState, gate: GateRegistryEntry, result: GateReviewResult): void {
  const decision: ManagedDecision = {
    id: `DEC-${gate.id}-${gate.phase}-${Date.now()}`,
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

export function gateAlreadyRecorded(state: ManagedState, gate: GateRegistryEntry): boolean {
  return state.decisions.some(
    (decision) =>
      decision.phase === gate.phase &&
      decision.title.startsWith(`${gate.id} `) &&
      isActivePassingDecision(decision) &&
      isGatePassingVerdict(decision.decision as GateVerdict)
  );
}

export function resolveGateDecisionStatus(
  state: ManagedState,
  gateId: string,
  phase: ProjectPhase
): string {
  const matches = state.decisions.filter(
    (d) => d.phase === phase && d.title.startsWith(`${gateId} `) && d.active !== false
  );
  if (matches.length === 0) return "pending";
  return matches[matches.length - 1].decision;
}
