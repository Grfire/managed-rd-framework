import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { spawnIterationRound } from "./iteration.js";
import { validateProductTestEvidence } from "./evidence-schema.js";
import type { ManagedState } from "./types.js";

describe("iteration", () => {
  it("spawns M2.x task chain", () => {
    const state: ManagedState = {
      schemaVersion: 2,
      project: { name: "Demo", phase: "completed", version: "1.0.0", updatedAt: "2026-01-01" },
      tasks: [
        {
          id: "TASK-REL-001",
          title: "rel",
          phase: "release",
          owner: "devops",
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
      decisions: [],
      iterations: [],
      gateStatus: {}
    };

    const { tasks, round } = spawnIterationRound(
      state,
      { projectName: "Demo", brief: "test" },
      { iterationId: "M2.5" }
    );

    assert.equal(tasks.length, 3);
    assert.equal(round.id, "M2.5");
    assert.ok(round.gateIds.includes("G6_M2_5"));
    assert.equal(state.project.phase, "engineering");
    assert.ok(state.tasks.some((t) => t.id === "TASK-ENG-M2_5"));
    assert.ok(state.tasks.some((t) => t.status === "ready"));
  });
});

describe("evidence-schema", () => {
  it("validates product-test-v1 JSON", () => {
    const issues = validateProductTestEvidence({
      schema: "product-test-v1",
      verdict: "ready_for_release",
      cases: [
        { id: "PTC-001", priority: "P0", verdict: "pass" },
        { id: "PTC-002", priority: "P1", verdict: "pass" }
      ],
      reason: { s0_s1_open: 0 }
    });
    assert.equal(issues.length, 0);
  });

  it("rejects failing P0 cases", () => {
    const issues = validateProductTestEvidence({
      schema: "product-test-v1",
      verdict: "ready_for_release",
      cases: [{ id: "PTC-001", priority: "P0", verdict: "fail" }]
    });
    assert.ok(issues.length > 0);
  });
});
