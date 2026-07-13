import { nowIso } from "./state.js";
import type { ManagedState, ManagedTask, OrchestratorConfig, TaskStatus } from "./types.js";

export function setTaskStatus(task: ManagedTask, status: TaskStatus): void {
  task.status = status;
  task.updatedAt = nowIso();
}

function priorityRank(priority: ManagedTask["priority"]): number {
  return { P0: 0, P1: 1, P2: 2, P3: 3 }[priority];
}

const DONE_STATUSES: TaskStatus[] = ["done", "approved"];

/** Cross-phase deps must be done/approved (gate passed); same-phase ready_for_review counts as complete. */
function isDepComplete(depTask: ManagedTask, forTask: ManagedTask): boolean {
  if (DONE_STATUSES.includes(depTask.status)) return true;
  if (depTask.phase === forTask.phase && depTask.status === "ready_for_review") return true;
  return false;
}

export function isDependencySatisfied(state: ManagedState, task: ManagedTask): boolean {
  const byId = new Map(state.tasks.map((t) => [t.id, t]));
  return task.dependencies.every((dep) => {
    const depTask = byId.get(dep);
    return depTask ? isDepComplete(depTask, task) : false;
  });
}

/** Promote failed tasks back to ready when retries remain (state-machine: failed → ready). */
export function promoteFailedRetries(state: ManagedState): number {
  let promoted = 0;
  for (const task of state.tasks) {
    if (task.status !== "failed") continue;
    if (task.retryCount >= task.retryLimit) continue;
    setTaskStatus(task, "ready");
    promoted += 1;
  }
  return promoted;
}

/** Recover orphan in_progress tasks after a crash (no matching active run). */
export function recoverStaleInProgress(state: ManagedState): number {
  const activeTaskIds = new Set(
    state.runs
      .filter((run) => run.status === "started")
      .map((run) => run.taskId)
  );

  let recovered = 0;
  for (const task of state.tasks) {
    if (task.status !== "in_progress") continue;
    if (activeTaskIds.has(task.id)) continue;
    setTaskStatus(task, "ready");
    recovered += 1;
  }
  return recovered;
}

export function prepareRunnableTasks(state: ManagedState): { promoted: number; recovered: number } {
  const promoted = promoteFailedRetries(state);
  const recovered = recoverStaleInProgress(state);
  return { promoted, recovered };
}

export function unlockReadyTasks(state: ManagedState): number {
  const byId = new Map(state.tasks.map((t) => [t.id, t]));
  let unlocked = 0;

  for (const task of state.tasks) {
    if (task.status !== "draft") continue;
    const ok = task.dependencies.every((dep) => {
      const depTask = byId.get(dep);
      return depTask ? isDepComplete(depTask, task) : false;
    });
    if (!ok) continue;
    setTaskStatus(task, "ready");
    unlocked += 1;
  }

  return unlocked;
}

export function selectReadyTasks(
  state: ManagedState,
  config: OrchestratorConfig,
  limit?: number
): ManagedTask[] {
  return state.tasks
    .filter((task) => task.status === "ready")
    .filter((task) => isDependencySatisfied(state, task))
    .sort((a, b) => priorityRank(a.priority) - priorityRank(b.priority))
    .slice(0, limit ?? config.maxConcurrentTasks);
}

/** Run async workers with a concurrency cap. */
export async function runWithConcurrency<T>(
  items: T[],
  concurrency: number,
  worker: (item: T) => Promise<void>
): Promise<void> {
  if (items.length === 0) return;

  const limit = Math.max(1, Math.min(concurrency, items.length));
  let index = 0;

  async function runWorker(): Promise<void> {
    while (index < items.length) {
      const current = items[index];
      index += 1;
      await worker(current);
    }
  }

  await Promise.all(Array.from({ length: limit }, () => runWorker()));
}
