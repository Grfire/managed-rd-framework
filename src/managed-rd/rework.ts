import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { PHASE_GATES } from "./gate-registry.js";
import { projectPath } from "./paths.js";
import { nowIso } from "./state.js";
import { setTaskStatus } from "./task-lifecycle.js";
import type {
  ChangeImpactAssessment,
  GateVerdict,
  ManagedState,
  ManagedTask,
  ProjectPhase,
  ReworkType,
  WwhBlock
} from "./types.js";
import type { GateRegistryEntry } from "./gate-registry.js";
import type { GateReviewResult } from "./types.js";

/** Default gates to invalidate per rework type (change-and-rework.md). */
export const REWORK_GATE_MAP: Record<ReworkType, string[]> = {
  R1: ["G6", "G7"],
  R2: ["G5", "G6", "G7"],
  R3: ["G2", "G3", "G5", "G6", "G7"],
  R4: ["G3", "G5", "G6", "G7"]
};

const GATE_TO_PHASE: Record<string, ProjectPhase> = {
  G1: "requirements",
  G2: "product_design",
  G3: "architecture",
  G4: "architecture",
  G5: "detailed_design",
  G6: "engineering",
  G7: "testing",
  G8: "release"
};

const PHASE_OWNER: Record<ProjectPhase, string> = {
  initialized: "project-manager",
  requirements: "requirements-analyst",
  product_design: "product-planner",
  architecture: "architect",
  detailed_design: "backend",
  engineering: "backend",
  testing: "testing",
  release: "devops",
  delivery: "delivery",
  completed: "project-manager"
};

export function gatePhaseForId(gateId: string): ProjectPhase | undefined {
  const runtime = PHASE_GATES.find((g) => g.id === gateId);
  if (runtime) return runtime.phase;
  return GATE_TO_PHASE[gateId];
}

export function invalidateGateDecisions(state: ManagedState, gateIds: string[]): number {
  let count = 0;
  for (const decision of state.decisions) {
    if (decision.active === false) continue;
    const gateId = gateIds.find((id) => decision.title.startsWith(`${id} `));
    if (!gateId) continue;
    decision.active = false;
    decision.rationale = `[superseded by rework] ${decision.rationale}`;
    count += 1;
    if (state.gateStatus) {
      state.gateStatus[gateId] = "pending";
    }
  }
  return count;
}

export function reopenTasks(state: ManagedState, taskIds: string[]): number {
  let count = 0;
  for (const taskId of taskIds) {
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task) continue;
    if (task.status === "done" || task.status === "approved") {
      setTaskStatus(task, "rework");
      setTaskStatus(task, "ready");
      task.retryCount = 0;
      count += 1;
    }
  }
  return count;
}

export function deprecateArtifactsForTasks(state: ManagedState, taskIds: string[]): number {
  let count = 0;
  for (const artifact of state.artifacts) {
    if (!artifact.sourceTaskId || !taskIds.includes(artifact.sourceTaskId)) continue;
    if (artifact.status === "approved") {
      artifact.status = "deprecated";
      artifact.updatedAt = nowIso();
      count += 1;
    }
  }
  return count;
}

function makeReworkTask(
  gate: GateRegistryEntry,
  conditions: string[],
  createdAt: string
): ManagedTask {
  const taskId = `TASK-REWORK-${gate.id}-${gate.phase}-${randomUUID().slice(0, 8)}`;
  const wwh: WwhBlock = {
    what: `Close ${gate.id} gate conditions from approved_with_changes review.`,
    where: `Phase ${gate.phase}; outputs per conditions.`,
    how: "Use change-impact-rework skill; verify against review record conditions."
  };

  return {
    id: taskId,
    title: `Rework: ${gate.id} conditions (${conditions.length})`,
    phase: gate.phase,
    owner: PHASE_OWNER[gate.phase],
    status: "ready",
    priority: "P0",
    dependencies: [],
    inputs: [gate.reviewRecordPath],
    outputs: [],
    acceptanceCriteria: conditions,
    constraints: ["Must not advance downstream gates until conditions verified."],
    wwh,
    reworkSource: `${gate.id}:${gate.phase}`,
    retryCount: 0,
    retryLimit: 2,
    createdAt,
    updatedAt: createdAt
  };
}

/** Spawn ready rework tasks from gate conditions (approved_with_changes). */
export function spawnConditionReworkTasks(
  state: ManagedState,
  gate: GateRegistryEntry,
  result: GateReviewResult
): ManagedTask[] {
  const conditions = result.conditions ?? [];
  if (conditions.length === 0) return [];

  const createdAt = nowIso();
  const reworkTask = makeReworkTask(gate, conditions, createdAt);
  state.tasks.push(reworkTask);

  if (state.gateStatus) {
    state.gateStatus[`${gate.id}_${gate.phase}_conditions`] = "open";
  }

  return [reworkTask];
}

export function resolveGatesForReworkType(reworkType: ReworkType, override?: string[]): string[] {
  return override?.length ? override : REWORK_GATE_MAP[reworkType];
}

export function applyChangeImpact(state: ManagedState, assessment: ChangeImpactAssessment): {
  invalidatedGates: number;
  reopenedTasks: number;
  deprecatedArtifacts: number;
} {
  const gateIds = resolveGatesForReworkType(assessment.reworkType, assessment.gatesToReopen);
  const invalidatedGates = invalidateGateDecisions(state, gateIds);
  const reopenedTasks = reopenTasks(state, assessment.taskIdsToReopen);
  const deprecatedArtifacts = deprecateArtifactsForTasks(state, assessment.taskIdsToReopen);

  const earliestPhase = gateIds
    .map((id) => gatePhaseForId(id))
    .filter((p): p is ProjectPhase => Boolean(p))
    .sort((a, b) => phaseOrder(a) - phaseOrder(b))[0];

  if (earliestPhase && phaseOrder(earliestPhase) < phaseOrder(state.project.phase)) {
    state.project.phase = earliestPhase;
    state.project.updatedAt = nowIso();
  }

  if (assessment.needsUser) {
    state.pipeline = {
      ...state.pipeline,
      status: "blocked",
      blockedReason: `Change ${assessment.changeId} requires user confirmation.`,
      iterationCount: state.pipeline?.iterationCount ?? 0
    };
  } else if (state.pipeline?.status === "blocked") {
    state.pipeline.status = "idle";
    state.pipeline.blockedReason = undefined;
  }

  for (const gateId of gateIds) {
    if (state.gateStatus) state.gateStatus[gateId] = "pending";
  }

  return { invalidatedGates, reopenedTasks, deprecatedArtifacts };
}

function phaseOrder(phase: ProjectPhase): number {
  const order: ProjectPhase[] = [
    "initialized",
    "requirements",
    "product_design",
    "architecture",
    "detailed_design",
    "engineering",
    "testing",
    "release",
    "delivery",
    "completed"
  ];
  return order.indexOf(phase);
}

/** Parse change-impact-assessment.md (minimal structured sections). */
export function parseChangeImpactFile(filePath: string): ChangeImpactAssessment {
  const absolute = projectPath(filePath);
  const text = readFileSync(absolute, "utf8");

  const changeId =
    text.match(/关联 Bug\/变更 ID[：:]\s*(.+)/)?.[1]?.trim() ||
    text.match(/Change ID[：:]\s*(.+)/i)?.[1]?.trim() ||
    `CHG-${Date.now()}`;

  const reworkMatch = text.match(/返工类型[：:]\s*(R[1-4])/);
  if (!reworkMatch) {
    throw new Error(`Missing 返工类型 R1–R4 in ${filePath}`);
  }
  const reworkType = reworkMatch[1] as ReworkType;

  const gatesToReopen: string[] = [];
  const gateSection = text.match(/## 4\. 需重过的门禁[\s\S]*?(?=## 5\.|$)/);
  if (gateSection) {
    const checked = gateSection[0].match(/G\d+/g) ?? [];
    gatesToReopen.push(...[...new Set(checked)]);
  }

  const taskIdsToReopen: string[] = [];
  const taskSection = text.match(/## 5\. 重开任务[\s\S]*?(?=## 6\.|$)/);
  if (taskSection) {
    const ids = taskSection[0].match(/TASK-[A-Z0-9_-]+/g) ?? [];
    taskIdsToReopen.push(...[...new Set(ids)]);
  }

  const needsUser = /## 6\. 用户决策项[\s\S]+/.test(text) && !/无|none|n\/a/i.test(
    text.match(/## 6\. 用户决策项[\s\S]*?(?=## 7\.|$)/)?.[0] ?? ""
  );

  return {
    changeId,
    reworkType,
    gatesToReopen,
    taskIdsToReopen,
    needsUser
  };
}

export function isActivePassingDecision(decision: { active?: boolean; decision: string }): boolean {
  if (decision.active === false) return false;
  const v = decision.decision as GateVerdict;
  return v === "approved" || v === "approved_with_changes";
}
