import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  isDependencySatisfied,
  prepareRunnableTasks,
  promoteFailedRetries,
  recoverStaleInProgress,
  selectReadyTasks,
  unlockReadyTasks
} from "./task-lifecycle.js";
import type { ManagedState, ManagedTask } from "./types.js";
import { defaultConfig } from "./state.js";

function baseTask(overrides: Partial<ManagedTask>): ManagedTask {
  return {
    id: "TASK-1",
    title: "t",
    phase: "requirements",
    owner: "requirements-analyst",
    status: "draft",
    priority: "P1",
    dependencies: [],
    inputs: [],
    outputs: [],
    acceptanceCriteria: [],
    constraints: [],
    wwh: { what: "w", where: "w", how: "h" },
    retryCount: 0,
    retryLimit: 2,
    createdAt: "2026-01-01",
    updatedAt: "2026-01-01",
    ...overrides
  };
}

function emptyState(tasks: ManagedTask[]): ManagedState {
  return {
    schemaVersion: 1,
    project: { name: "t", phase: "requirements", version: "0.1.0", updatedAt: "2026-01-01" },
    tasks,
    artifacts: [],
    runs: [],
    risks: [],
    decisions: []
  };
}

describe("task-lifecycle", () => {
  it("promotes failed tasks with retries remaining", () => {
    const state = emptyState([
      baseTask({ id: "A", status: "failed", retryCount: 1, retryLimit: 2 })
    ]);
    assert.equal(promoteFailedRetries(state), 1);
    assert.equal(state.tasks[0]?.status, "ready");
  });

  it("does not promote failed tasks at retry limit", () => {
    const state = emptyState([
      baseTask({ id: "A", status: "failed", retryCount: 2, retryLimit: 2 })
    ]);
    assert.equal(promoteFailedRetries(state), 0);
    assert.equal(state.tasks[0]?.status, "failed");
  });

  it("recovers orphan in_progress without active run", () => {
    const state = emptyState([baseTask({ id: "A", status: "in_progress" })]);
    assert.equal(recoverStaleInProgress(state), 1);
    assert.equal(state.tasks[0]?.status, "ready");
  });

  it("keeps in_progress when a run is still started", () => {
    const state = emptyState([baseTask({ id: "A", status: "in_progress" })]);
    state.runs.push({
      id: "run-1",
      taskId: "A",
      owner: "requirements-analyst",
      mode: "execute",
      status: "started",
      startedAt: "2026-01-01"
    });
    assert.equal(recoverStaleInProgress(state), 0);
    assert.equal(state.tasks[0]?.status, "in_progress");
  });

  it("unlocks same-phase draft when dependency is ready_for_review", () => {
    const state = emptyState([
      baseTask({ id: "A", phase: "architecture", status: "ready_for_review" }),
      baseTask({
        id: "B",
        phase: "architecture",
        status: "draft",
        dependencies: ["A"]
      })
    ]);
    assert.equal(unlockReadyTasks(state), 1);
    assert.equal(state.tasks[1]?.status, "ready");
    assert.equal(isDependencySatisfied(state, state.tasks[1]!), true);
    assert.equal(selectReadyTasks(state, defaultConfig)[0]?.id, "B");
  });

  it("does not unlock cross-phase draft when dependency is only ready_for_review", () => {
    const state = emptyState([
      baseTask({ id: "A", phase: "requirements", status: "ready_for_review" }),
      baseTask({
        id: "B",
        phase: "product_design",
        status: "draft",
        dependencies: ["A"]
      })
    ]);
    assert.equal(unlockReadyTasks(state), 0);
    assert.equal(state.tasks[1]?.status, "draft");
    assert.equal(isDependencySatisfied(state, state.tasks[1]!), false);
  });

  it("unlocks draft tasks when dependencies are done", () => {
    const state = emptyState([
      baseTask({ id: "A", status: "done" }),
      baseTask({ id: "B", status: "draft", dependencies: ["A"] })
    ]);
    assert.equal(unlockReadyTasks(state), 1);
    assert.equal(state.tasks[1]?.status, "ready");
  });

  it("selectReadyTasks respects dependency satisfaction", () => {
    const state = emptyState([
      baseTask({ id: "A", status: "ready" }),
      baseTask({ id: "B", status: "ready", dependencies: ["A"] })
    ]);
    assert.equal(selectReadyTasks(state, defaultConfig).length, 1);
    state.tasks[0]!.status = "done";
    assert.equal(isDependencySatisfied(state, state.tasks[1]!), true);
    assert.equal(selectReadyTasks(state, defaultConfig).length, 1);
    assert.equal(selectReadyTasks(state, defaultConfig)[0]?.id, "B");
  });

  it("prepareRunnableTasks combines retry and stale recovery", () => {
    const state = emptyState([
      baseTask({ id: "A", status: "failed", retryCount: 0, retryLimit: 2 }),
      baseTask({ id: "B", status: "in_progress" })
    ]);
    const result = prepareRunnableTasks(state);
    assert.equal(result.promoted, 1);
    assert.equal(result.recovered, 1);
    assert.equal(state.tasks[0]?.status, "ready");
    assert.equal(state.tasks[1]?.status, "ready");
  });
});
