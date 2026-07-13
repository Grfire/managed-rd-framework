import { existsSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { projectPath } from "./paths.js";
import {
  gateAlreadyRecorded,
  gateForPhase,
  isGatePassingVerdict,
  phaseReadyForGate,
  recordGateDecision,
  runGateReview
} from "./gates.js";
import { buildTaskPrompt } from "./prompts.js";
import { dispatchTaskWithSdk, requireApiKey } from "./sdk.js";
import { appendRunLog, nowIso, saveState } from "./state.js";
import { runIterationGateIfReady } from "./iteration-gates.js";
import { spawnConditionReworkTasks } from "./rework.js";
import { workTasksForPhase } from "./task-blueprint.js";
import {
  prepareRunnableTasks,
  runWithConcurrency,
  selectReadyTasks,
  setTaskStatus,
  unlockReadyTasks
} from "./task-lifecycle.js";
import type {
  ManagedArtifact,
  ManagedRun,
  ManagedState,
  ManagedTask,
  OrchestratorConfig,
  ProjectPhase
} from "./types.js";

export interface PipelineOptions {
  execute: boolean;
  maxIterations?: number;
  limit?: number;
}

function registerTaskArtifacts(state: ManagedState, task: ManagedTask): void {
  for (const outputPath of task.outputs) {
    const absolute = projectPath(outputPath);
    if (!existsSync(absolute)) continue;

    const existing = state.artifacts.find((artifact) => artifact.path === outputPath);
    if (existing) {
      existing.status = "ready_for_review";
      existing.sourceTaskId = task.id;
      existing.updatedAt = nowIso();
      continue;
    }

    const artifact: ManagedArtifact = {
      id: `ART-${task.id}-${randomUUID().slice(0, 8)}`,
      path: outputPath,
      phase: task.phase,
      owner: task.owner,
      status: "ready_for_review",
      sourceTaskId: task.id,
      updatedAt: nowIso()
    };
    state.artifacts.push(artifact);
  }
}

async function dispatchDryRun(task: ManagedTask, state: ManagedState): Promise<ManagedRun> {
  const run: ManagedRun = {
    id: `run-${randomUUID()}`,
    taskId: task.id,
    owner: task.owner,
    mode: "dry-run",
    status: "planned",
    startedAt: nowIso(),
    finishedAt: nowIso()
  };

  appendRunLog(run, {
    prompt: buildTaskPrompt(task, state),
    note: "Dry-run only. No Cursor SDK run was created."
  });

  console.log(`DRY-RUN ${task.id}: ${task.title}`);
  return run;
}

function markPhaseTasksDone(state: ManagedState, phase: ProjectPhase): void {
  for (const task of workTasksForPhase(state.tasks, phase)) {
    if (task.status === "ready_for_review") {
      setTaskStatus(task, "done");
      for (const artifact of state.artifacts.filter((a) => a.sourceTaskId === task.id)) {
        artifact.status = "approved";
        artifact.updatedAt = nowIso();
      }
    }
  }
}

function advanceProjectPhase(state: ManagedState, nextPhase: ProjectPhase): void {
  state.project.phase = nextPhase;
  state.project.updatedAt = nowIso();
}

function allPipelineTasksDone(state: ManagedState): boolean {
  return state.tasks.length > 0 && state.tasks.every((task) => task.status === "done" || task.status === "cancelled");
}

async function executeOneTask(
  state: ManagedState,
  task: ManagedTask,
  config: OrchestratorConfig,
  options: PipelineOptions
): Promise<void> {
  setTaskStatus(task, "in_progress");

  const run = options.execute
    ? await dispatchTaskWithSdk(task, config, buildTaskPrompt(task, state))
      : await dispatchDryRun(task, state);

  state.runs.push(run);

  if (options.execute) {
    if (run.status === "finished") {
      registerTaskArtifacts(state, task);
      setTaskStatus(task, "ready_for_review");
      console.log(`EXECUTE ${task.id}: finished → ready_for_review`);
    } else {
      task.retryCount += 1;
      setTaskStatus(task, task.retryCount >= task.retryLimit ? "blocked" : "failed");
      console.log(`EXECUTE ${task.id}: ${run.status} (${run.error ?? "unknown"})`);
    }
  } else {
    registerTaskArtifacts(state, task);
    setTaskStatus(task, "ready_for_review");
    console.log(`DRY-RUN ${task.id}: prompt logged → simulated ready_for_review`);
  }
}

async function runReadyWorkTasks(
  state: ManagedState,
  config: OrchestratorConfig,
  options: PipelineOptions
): Promise<number> {
  const tasks = selectReadyTasks(state, config, options.limit);
  if (tasks.length === 0) return 0;

  const concurrency = options.limit ?? config.maxConcurrentTasks;
  await runWithConcurrency(tasks, concurrency, async (task) => {
    await executeOneTask(state, task, config, options);
  });

  return tasks.length;
}

async function runPhaseGateIfReady(
  state: ManagedState,
  config: OrchestratorConfig,
  options: PipelineOptions
): Promise<boolean> {
  const currentPhase = state.project.phase;
  if (currentPhase === "completed" || currentPhase === "initialized") return false;

  const gate = gateForPhase(currentPhase);
  if (!gate) return false;
  if (!phaseReadyForGate(state, currentPhase)) return false;
  if (gateAlreadyRecorded(state, gate)) {
    advanceProjectPhase(state, gate.nextPhase);
    unlockReadyTasks(state);
    return true;
  }

  console.log(`GATE ${gate.id}: reviewing phase ${currentPhase}...`);
  const result = await runGateReview(gate, state, config, options.execute && config.autoGateOnExecute);
  recordGateDecision(state, gate, result);

  if (result.verdict === "needs_user") {
    state.pipeline = {
      ...state.pipeline,
      status: "blocked",
      blockedReason: `Gate ${gate.id} requires user decision. See ${gate.reviewRecordPath}.`,
      iterationCount: state.pipeline?.iterationCount ?? 0
    };
    console.log(`GATE ${gate.id}: needs_user — pipeline blocked.`);
    return true;
  }

  if (!isGatePassingVerdict(result.verdict)) {
    state.pipeline = {
      ...state.pipeline,
      status: "blocked",
      blockedReason: `Gate ${gate.id} rejected. See ${gate.reviewRecordPath}.`,
      iterationCount: state.pipeline?.iterationCount ?? 0
    };
    console.log(`GATE ${gate.id}: rejected — pipeline blocked.`);
    return true;
  }

  markPhaseTasksDone(state, currentPhase);
  advanceProjectPhase(state, gate.nextPhase);
  const unlocked = unlockReadyTasks(state);

  if (result.verdict === "approved_with_changes" && result.conditions?.length) {
    const reworkTasks = spawnConditionReworkTasks(state, gate, result);
    console.log(
      `GATE ${gate.id}: spawned ${reworkTasks.length} condition rework task(s): ${reworkTasks.map((t) => t.id).join(", ")}`
    );
  }

  console.log(`GATE ${gate.id}: ${result.verdict} → phase ${gate.nextPhase}, unlocked ${unlocked} tasks.`);

  if (gate.nextPhase === "completed") {
    state.pipeline = {
      ...state.pipeline,
      status: "completed",
      iterationCount: state.pipeline?.iterationCount ?? 0
    };
  }

  return true;
}

export async function runPipeline(state: ManagedState, config: OrchestratorConfig, options: PipelineOptions): Promise<void> {
  if (options.execute) requireApiKey();

  const maxIterations = options.maxIterations ?? config.pipelineMaxIterations;
  state.pipeline = {
    status: "running",
    brief: state.pipeline?.brief,
    startedAt: state.pipeline?.startedAt ?? nowIso(),
    iterationCount: state.pipeline?.iterationCount ?? 0
  };

  if (state.tasks.length === 0) {
    console.log("No pipeline tasks. Run: npm run rd:intake -- --brief \"...\"");
    return;
  }

  const { promoted, recovered } = prepareRunnableTasks(state);
  if (promoted > 0) console.log(`Recovered ${promoted} failed task(s) → ready (retries remaining).`);
  if (recovered > 0) console.log(`Recovered ${recovered} stale in_progress task(s) → ready.`);

  unlockReadyTasks(state);

  for (let i = 0; i < maxIterations; i += 1) {
    state.pipeline.iterationCount += 1;
    state.pipeline.lastIterationAt = nowIso();

    if (allPipelineTasksDone(state)) {
      state.project.phase = "completed";
      state.pipeline.status = "completed";
      saveState(state, config);
      console.log("Pipeline completed: all tasks done.");
      return;
    }

    if (state.pipeline.status === "blocked") {
      saveState(state, config);
      console.log(`Pipeline blocked: ${state.pipeline.blockedReason ?? "unknown"}`);
      return;
    }

    const ranTasks = await runReadyWorkTasks(state, config, options);
    const unlockedAfterWork = unlockReadyTasks(state);
    const ranGate = await runPhaseGateIfReady(state, config, options);
    const ranIterGate = await runIterationGateIfReady(state, config, options.execute);

    saveState(state, config);

    if (ranTasks === 0 && !ranGate && !ranIterGate) {
      const pending = state.tasks.filter(
        (t) => !["done", "cancelled", "blocked"].includes(t.status)
      );
      if (pending.length === 0) {
        state.pipeline.status = "completed";
        state.project.phase = "completed";
        saveState(state, config);
        console.log("Pipeline completed.");
        return;
      }

      console.log("Pipeline stalled: no ready tasks and no gate to run.");
      console.log(`  phase: ${state.project.phase}`);
      console.log(`  pending: ${pending.map((t) => `${t.id}(${t.status})`).join(", ")}`);
      state.pipeline.status = "blocked";
      state.pipeline.blockedReason = "No runnable tasks; check dependencies or failed/blocked tasks.";
      saveState(state, config);
      return;
    }

    console.log(
      `Iteration ${i + 1}: tasks=${ranTasks}, unlocked=${unlockedAfterWork}, gate=${ranGate}, iterGate=${ranIterGate}`
    );
  }

  state.pipeline.status = "blocked";
  state.pipeline.blockedReason = `Reached max iterations (${maxIterations}).`;
  saveState(state, config);
  console.log(`Pipeline stopped: max iterations (${maxIterations}) reached.`);
}
