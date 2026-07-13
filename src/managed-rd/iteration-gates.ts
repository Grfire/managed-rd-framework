import { existsSync, readFileSync } from "node:fs";
import { projectPath } from "./paths.js";
import { runEvidenceGateReview } from "./evidence.js";
import {
  isGatePassingVerdict,
  recordGateDecision,
  runStructuralGateReview
} from "./gates.js";
import { iterationSlug } from "./iteration.js";
import type { GateRegistryEntry } from "./gate-registry.js";
import type { GateReviewResult, ManagedState, ManagedTask, OrchestratorConfig, ProjectPhase } from "./types.js";
import { spawnConditionReworkTasks } from "./rework.js";

const ITERATION_GATE_TASK_SUFFIX: Record<string, string> = {
  G5: "TASK-DD",
  G6: "TASK-ENG",
  G7: "TASK-TEST",
  G8: "TASK-REL"
};

export function iterationGateDefinition(
  gateId: string,
  iterationId: string,
  phase: ProjectPhase
): GateRegistryEntry {
  const tag = iterationId.toLowerCase();
  const base = gateId.split("_")[0] ?? gateId;
  const recordPaths: Record<string, string> = {
    G5: `docs/04-engineering/g5-${tag}-review-record.md`,
    G6: `docs/04-engineering/g6-${tag}-review-record.md`,
    G7: `docs/04-engineering/g7-${tag}-review-record.md`,
    G8: `docs/04-engineering/g8-${tag}-review-record.md`
  };

  return {
    id: gateId,
    phase,
    title: `${gateId} ${iterationId} Review`,
    displayName: `${gateId} ${iterationId}`,
    coversDocGates: [base],
    reviewRecordPath: recordPaths[base] ?? `docs/04-engineering/${gateId.toLowerCase()}-review-record.md`,
    checklistPath: "docs/00-governance/review-gates.md",
    nextPhase: phase
  };
}

function tasksForIteration(state: ManagedState, iterationId: string): ManagedTask[] {
  return state.tasks.filter((t) => t.iterationId === iterationId);
}

function gatePhaseForIterationGate(gateId: string): ProjectPhase {
  const base = gateId.split("_")[0] ?? gateId;
  const map: Record<string, ProjectPhase> = {
    G5: "detailed_design",
    G6: "engineering",
    G7: "testing",
    G8: "release"
  };
  return map[base] ?? "engineering";
}

function taskReadyForIterationGate(state: ManagedState, iterationId: string, gateId: string): boolean {
  const slug = iterationSlug(iterationId);
  const base = gateId.split("_")[0] ?? gateId;
  const prefix = ITERATION_GATE_TASK_SUFFIX[base];
  if (!prefix) return false;

  const taskId = `${prefix}-${slug}`;
  const task = state.tasks.find((t) => t.id === taskId);
  if (!task) return base === "G5";
  return task.status === "ready_for_review" || task.status === "done";
}

function isPassingGateStatus(status: string | undefined): boolean {
  return status === "approved" || status === "approved_with_changes";
}

export function findPendingIterationGate(
  state: ManagedState
): { iterationId: string; gateId: string } | undefined {
  const active = state.iterations?.find((r) => r.status === "active");
  if (!active || !state.gateStatus) return undefined;

  for (const gateId of active.gateIds) {
    if (state.gateStatus[gateId] !== "pending") continue;
    if (!taskReadyForIterationGate(state, active.id, gateId)) continue;
    return { iterationId: active.id, gateId };
  }

  return undefined;
}

export async function runIterationGateIfReady(
  state: ManagedState,
  config: OrchestratorConfig,
  execute: boolean
): Promise<boolean> {
  const pending = findPendingIterationGate(state);
  if (!pending) return false;

  const phase = gatePhaseForIterationGate(pending.gateId);
  const gate = iterationGateDefinition(pending.gateId, pending.iterationId, phase);
  const phaseTasks = tasksForIteration(state, pending.iterationId).filter((t) => t.phase === phase);
  const slice: ManagedState = { ...state, tasks: phaseTasks };

  let result: GateReviewResult = runStructuralGateReview(gate, slice);

  if (result.verdict !== "rejected" && config.requireReactEvidence !== false && phaseTasks.length > 0) {
    const evidence = runEvidenceGateReview(gate, phaseTasks);
    if (evidence.verdict === "rejected") {
      result = {
        gateId: gate.id,
        verdict: "rejected",
        rationale: evidence.rationale,
        reviewRecordPath: gate.reviewRecordPath,
        conditions: evidence.conditions
      };
    }
  }

  if (!execute && result.verdict !== "rejected") {
    result = {
      ...result,
      verdict: "approved",
      rationale: `Dry-run iteration gate ${gate.id} passed.`
    };
  }

  recordGateDecision(state, gate, result);
  state.gateStatus = state.gateStatus ?? {};
  state.gateStatus[pending.gateId] = result.verdict;

  if (result.verdict === "approved_with_changes" && result.conditions?.length) {
    spawnConditionReworkTasks(state, gate, result);
  }

  const round = state.iterations?.find((r) => r.id === pending.iterationId);
  if (round && round.gateIds.every((id) => isPassingGateStatus(state.gateStatus?.[id]))) {
    round.status = "completed";
  }

  if (!isGatePassingVerdict(result.verdict)) {
    state.pipeline = {
      ...state.pipeline,
      status: "blocked",
      blockedReason: `Iteration gate ${pending.gateId} ${result.verdict}.`,
      iterationCount: state.pipeline?.iterationCount ?? 0
    };
  }

  console.log(`ITERATION GATE ${pending.gateId}: ${result.verdict}`);
  return true;
}

export function readSessionTelemetry(): {
  sessions: number;
  inputTokens: number;
  outputTokens: number;
  lastSessionAt?: string;
} {
  const logPath = projectPath(".managed-rd/logs/session-stop.jsonl");
  if (!existsSync(logPath)) {
    return { sessions: 0, inputTokens: 0, outputTokens: 0 };
  }

  let sessions = 0;
  let inputTokens = 0;
  let outputTokens = 0;
  let lastSessionAt: string | undefined;

  for (const line of readFileSync(logPath, "utf8").split("\n").filter(Boolean)) {
    try {
      const entry = JSON.parse(line) as {
        ts?: string;
        input_tokens?: number;
        output_tokens?: number;
      };
      sessions += 1;
      inputTokens += entry.input_tokens ?? 0;
      outputTokens += entry.output_tokens ?? 0;
      lastSessionAt = entry.ts ?? lastSessionAt;
    } catch {
      // skip
    }
  }

  return { sessions, inputTokens, outputTokens, lastSessionAt };
}

export function summarizeRunTelemetry(state: ManagedState): {
  totalRuns: number;
  finishedRuns: number;
  errorRuns: number;
} {
  return {
    totalRuns: state.runs.length,
    finishedRuns: state.runs.filter((r) => r.status === "finished").length,
    errorRuns: state.runs.filter((r) => r.status === "error").length
  };
}
