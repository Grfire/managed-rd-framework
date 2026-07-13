import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  applyChangeImpact,
  invalidateGateDecisions,
  reopenTasks,
  REWORK_GATE_MAP,
  spawnConditionReworkTasks
} from "./rework.js";
import { gateForPhase } from "./gate-registry.js";
import type { ManagedState } from "./types.js";

function emptyState(): ManagedState {
  return {
    schemaVersion: 2,
    project: { name: "t", phase: "testing", version: "0.1.0", updatedAt: "2026-01-01" },
    tasks: [
      {
        id: "TASK-ENG-BE",
        title: "eng",
        phase: "engineering",
        owner: "backend",
        status: "done",
        priority: "P0",
        dependencies: [],
        inputs: [],
        outputs: [],
        acceptanceCriteria: [],
        constraints: [],
        wwh: { what: "w", where: "w", how: "h" },
        retryCount: 0,
        retryLimit: 2,
        createdAt: "2026-01-01",
        updatedAt: "2026-01-01"
      }
    ],
    artifacts: [],
    runs: [],
    risks: [],
    decisions: [
      {
        id: "DEC-G6-engineering-1",
        phase: "engineering",
        title: "G6 Code Review Gate",
        decision: "approved",
        rationale: "ok",
        owner: "project-manager",
        createdAt: "2026-01-01",
        active: true
      }
    ],
    gateStatus: { G6: "approved" }
  };
}

describe("rework", () => {
  it("maps rework types to gates", () => {
    assert.deepEqual(REWORK_GATE_MAP.R1, ["G6", "G7"]);
    assert.ok(REWORK_GATE_MAP.R4.includes("G3"));
  });

  it("invalidates gate decisions", () => {
    const state = emptyState();
    const count = invalidateGateDecisions(state, ["G6"]);
    assert.equal(count, 1);
    assert.equal(state.decisions[0]?.active, false);
    assert.equal(state.gateStatus?.G6, "pending");
  });

  it("reopens done tasks", () => {
    const state = emptyState();
    assert.equal(reopenTasks(state, ["TASK-ENG-BE"]), 1);
    assert.equal(state.tasks[0]?.status, "ready");
  });

  it("spawns condition rework tasks", () => {
    const state = emptyState();
    const gate = gateForPhase("engineering")!;
    const spawned = spawnConditionReworkTasks(state, gate, {
      gateId: "G6",
      verdict: "approved_with_changes",
      rationale: "minor gaps",
      reviewRecordPath: gate.reviewRecordPath,
      conditions: ["Add regression test for API-001"]
    });
    assert.equal(spawned.length, 1);
    assert.equal(spawned[0]?.status, "ready");
    assert.ok(spawned[0]?.id.startsWith("TASK-REWORK-G6"));
  });

  it("applies change impact assessment", () => {
    const state = emptyState();
    const result = applyChangeImpact(state, {
      changeId: "BUG-001",
      reworkType: "R1",
      gatesToReopen: ["G6", "G7"],
      taskIdsToReopen: ["TASK-ENG-BE"]
    });
    assert.equal(result.invalidatedGates, 1);
    assert.equal(result.reopenedTasks, 1);
    assert.equal(state.project.phase, "engineering");
  });
});
