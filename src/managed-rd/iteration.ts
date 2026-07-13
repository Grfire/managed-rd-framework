import { randomUUID } from "node:crypto";
import { nowIso } from "./state.js";
import { setTaskStatus, unlockReadyTasks } from "./task-lifecycle.js";
import type { BlueprintContext } from "./task-blueprint.js";
import type { IterationRound, ManagedState, ManagedTask, ProjectPhase } from "./types.js";

export interface SpawnIterationOptions {
  iterationId: string;
  includeDesign?: boolean;
  /** Task id that must complete before engineering (default: last TASK-REL-* or TASK-DEL-001) */
  dependsOn?: string;
}

export function iterationSlug(iterationId: string): string {
  return iterationId.replace(/\./g, "_").toUpperCase();
}

function iterationTag(iterationId: string): string {
  return iterationId.toLowerCase();
}

function findLastReleaseTask(state: ManagedState): string | undefined {
  const relTasks = state.tasks.filter((t) => t.id.startsWith("TASK-REL-"));
  return relTasks[relTasks.length - 1]?.id ?? state.tasks.find((t) => t.id === "TASK-DEL-001")?.id;
}

function baseTask(
  partial: Omit<ManagedTask, "createdAt" | "updatedAt" | "retryCount">,
  createdAt: string
): ManagedTask {
  return {
    ...partial,
    retryCount: 0,
    createdAt,
    updatedAt: createdAt
  };
}

export function buildIterationTasks(
  ctx: BlueprintContext,
  options: SpawnIterationOptions,
  createdAt: string
): ManagedTask[] {
  const slug = iterationSlug(options.iterationId);
  const tag = iterationTag(options.iterationId);
  const tasks: ManagedTask[] = [];

  let engDeps: string[] = [];
  if (options.includeDesign) {
    const ddTask = baseTask(
      {
        id: `TASK-DD-${slug}`,
        title: `${options.iterationId} detailed design delta`,
        phase: "detailed_design",
        owner: "backend",
        status: "draft",
        priority: "P0",
        dependencies: options.dependsOn ? [options.dependsOn] : [],
        inputs: ["docs/04-engineering/detailed-design.md"],
        outputs: [`docs/04-engineering/detailed-design-${tag}.md`],
        acceptanceCriteria: [`Design delta for ${options.iterationId} is consistent with upstream PRD.`],
        constraints: ["Do not break approved baseline without change-impact assessment."],
        wwh: {
          what: `Detailed design delta for ${options.iterationId}.`,
          where: `docs/04-engineering/detailed-design-${tag}.md`,
          how: "Use detailed-design-workshop skill."
        },
        iterationId: options.iterationId,
        retryLimit: 2
      },
      createdAt
    );
    tasks.push(ddTask);
    engDeps = [ddTask.id];
  } else if (options.dependsOn) {
    engDeps = [options.dependsOn];
  }

  const engTask = baseTask(
    {
      id: `TASK-ENG-${slug}`,
      title: `${options.iterationId} engineering`,
      phase: "engineering",
      owner: "backend",
      status: "draft",
      priority: "P0",
      dependencies: engDeps,
      inputs: ["docs/04-engineering/detailed-design.md"],
      outputs: ["src/"],
      acceptanceCriteria: [`Implementation for ${options.iterationId} complete with verification evidence.`],
      constraints: ["Follow engineering-execution and ReAct evidence protocol."],
      wwh: {
        what: `Implement ${options.iterationId} scope for ${ctx.projectName}.`,
        where: "src/ and verification JSON.",
        how: "Use engineering-execution skill."
      },
      reactArtifact: `docs/04-engineering/${tag}-verification-evidence.json`,
      evidenceSchema: "task-response-v2",
      iterationId: options.iterationId,
      retryLimit: 2
    },
    createdAt
  );
  tasks.push(engTask);

  const testTask = baseTask(
    {
      id: `TASK-TEST-${slug}`,
      title: `${options.iterationId} test closure`,
      phase: "testing",
      owner: "testing",
      status: "draft",
      priority: "P0",
      dependencies: [engTask.id],
      inputs: ["docs/04-engineering/test-plan.md"],
      outputs: [`docs/04-engineering/g7-${tag}-integration-test.md`],
      acceptanceCriteria: ["Code-level and product tests pass for iteration scope."],
      constraints: ["S0/S1 must be zero before release."],
      wwh: {
        what: `Test ${options.iterationId} for ${ctx.projectName}.`,
        where: `docs/04-engineering/product-test-evidence-${tag}.json`,
        how: "Use test-self-challenge skill."
      },
      reactArtifact: `docs/04-engineering/product-test-evidence-${tag}.json`,
      evidenceSchema: "product-test-v1",
      iterationId: options.iterationId,
      retryLimit: 2
    },
    createdAt
  );
  tasks.push(testTask);

  const relTask = baseTask(
    {
      id: `TASK-REL-${slug}`,
      title: `${options.iterationId} release`,
      phase: "release",
      owner: "devops",
      status: "draft",
      priority: "P0",
      dependencies: [testTask.id],
      inputs: ["docs/04-engineering/release-plan.md"],
      outputs: [`docs/04-engineering/release-note-${tag}.md`, "VERSION"],
      acceptanceCriteria: [`Release note and version bumped for ${options.iterationId}.`],
      constraints: ["Reproducible deployment."],
      wwh: {
        what: `Release ${options.iterationId}.`,
        where: "VERSION and release-note.",
        how: "Use release-packaging skill."
      },
      reactArtifact: `docs/04-engineering/${tag}-release-verification-evidence.json`,
      iterationId: options.iterationId,
      retryLimit: 2
    },
    createdAt
  );
  tasks.push(relTask);

  return tasks;
}

export function iterationGateIds(slug: string): string[] {
  return [`G5_${slug}`, `G6_${slug}`, `G7_${slug}`, `G8_${slug}`];
}

export function spawnIterationRound(
  state: ManagedState,
  ctx: BlueprintContext,
  options: SpawnIterationOptions
): { tasks: ManagedTask[]; round: IterationRound } {
  const existing = state.iterations?.find((r) => r.id === options.iterationId);
  if (existing) {
    throw new Error(`Iteration ${options.iterationId} already exists.`);
  }

  const dependsOn = options.dependsOn ?? findLastReleaseTask(state);
  const createdAt = nowIso();
  const tasks = buildIterationTasks(ctx, { ...options, dependsOn }, createdAt);
  const slug = iterationSlug(options.iterationId);

  const first = tasks[0];
  if (first && first.dependencies.length === 0) {
    setTaskStatus(first, "ready");
  } else if (dependsOn) {
    const dep = state.tasks.find((t) => t.id === dependsOn);
    if (dep && (dep.status === "done" || dep.status === "approved")) {
      setTaskStatus(first!, "ready");
    }
  }

  state.tasks.push(...tasks);
  unlockReadyTasks(state);

  const gateIds = iterationGateIds(slug);
  state.gateStatus = state.gateStatus ?? {};
  for (const gateId of gateIds) {
    state.gateStatus[gateId] = "pending";
  }

  const round: IterationRound = {
    id: options.iterationId,
    status: "active",
    taskIds: tasks.map((t) => t.id),
    gateIds,
    createdAt
  };

  state.iterations = [...(state.iterations ?? []), round];

  if (state.project.phase === "completed" || phaseOrder(state.project.phase) < phaseOrder("engineering")) {
    state.project.phase = "engineering";
  }
  state.project.updatedAt = nowIso();
  state.pipeline = {
    ...state.pipeline,
    status: "idle",
    blockedReason: undefined,
    iterationCount: state.pipeline?.iterationCount ?? 0
  };

  return { tasks, round };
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
