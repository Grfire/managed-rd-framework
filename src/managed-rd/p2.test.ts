import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { approveGate } from "./gate-approval.js";
import { findPendingIterationGate } from "./iteration-gates.js";
import { extractRequirementIds, validateEvidenceRequirementCoverage } from "./traceability.js";
import type { ManagedState } from "./types.js";

describe("traceability", () => {
  it("extracts REQ ids", () => {
    const ids = extractRequirementIds("See REQ-001 and REQ-002; duplicate REQ-001.");
    assert.deepEqual(ids, ["REQ-001", "REQ-002"]);
  });

  it("flags missing and unknown requirement refs", () => {
    const issues = validateEvidenceRequirementCoverage(["REQ-001"], ["REQ-099"], ["REQ-001", "REQ-002"]);
    assert.ok(issues.some((i) => i.includes("REQ-099")));
  });
});

describe("gate-approval", () => {
  it("unblocks pipeline on manual approve", () => {
    const state: ManagedState = {
      schemaVersion: 2,
      project: { name: "t", phase: "testing", version: "0.1.0", updatedAt: "2026-01-01" },
      tasks: [],
      artifacts: [],
      runs: [],
      risks: [],
      decisions: [],
      pipeline: { status: "blocked", blockedReason: "Gate G7 requires user", iterationCount: 1 }
    };

    approveGate(state, {
      gateId: "G7",
      phase: "testing",
      verdict: "approved",
      rationale: "PM sign-off"
    });

    assert.equal(state.pipeline?.status, "idle");
    assert.equal(state.gateStatus?.G7, "approved");
  });
});

describe("iteration-gates", () => {
  it("finds pending iteration gate when eng task ready", () => {
    const state: ManagedState = {
      schemaVersion: 2,
      project: { name: "t", phase: "engineering", version: "1.0.0", updatedAt: "2026-01-01" },
      tasks: [
        {
          id: "TASK-ENG-M2_5",
          title: "eng",
          phase: "engineering",
          owner: "backend",
          status: "ready_for_review",
          priority: "P0",
          dependencies: [],
          inputs: [],
          outputs: ["src/"],
          acceptanceCriteria: [],
          constraints: [],
          wwh: { what: "w", where: "w", how: "h" },
          retryCount: 0,
          retryLimit: 2,
          createdAt: "2026-01-01",
          updatedAt: "2026-01-01",
          iterationId: "M2.5"
        }
      ],
      artifacts: [],
      runs: [],
      risks: [],
      decisions: [],
      iterations: [
        {
          id: "M2.5",
          status: "active",
          taskIds: ["TASK-ENG-M2_5"],
          gateIds: ["G6_M2_5", "G7_M2_5"],
          createdAt: "2026-01-01"
        }
      ],
      gateStatus: { G6_M2_5: "pending", G7_M2_5: "pending" }
    };

    const pending = findPendingIterationGate(state);
    assert.equal(pending?.gateId, "G6_M2_5");
  });
});
