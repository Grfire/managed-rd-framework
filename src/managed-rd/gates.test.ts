import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DASHBOARD_GATES, gateForPhase, PHASE_GATES } from "./gate-registry.js";
import { isGatePassingVerdict, resolveGateDecisionStatus } from "./gates.js";
import type { ManagedState } from "./types.js";

describe("gate-registry", () => {
  it("aligns runtime gate ids with review record paths", () => {
    for (const gate of PHASE_GATES) {
      if (gate.id === "G8" && gate.phase === "delivery") {
        assert.match(gate.reviewRecordPath, /g8-delivery-review-record\.md$/);
        continue;
      }
      if (gate.id === "G8" && gate.phase === "release") {
        assert.match(gate.reviewRecordPath, /g8-release-review-record\.md$/);
        continue;
      }
      const expectedNum = gate.id.replace("G", "");
      assert.ok(
        gate.reviewRecordPath.includes(`g${expectedNum}-review-record`) ||
          gate.reviewRecordPath.includes(`g${expectedNum}-`),
        `${gate.id} path ${gate.reviewRecordPath} should reference g${expectedNum}`
      );
    }
  });

  it("maps detailed_design to doc gate G5", () => {
    const gate = gateForPhase("detailed_design");
    assert.equal(gate?.id, "G5");
    assert.deepEqual(gate?.coversDocGates, ["G5"]);
  });

  it("exposes eight dashboard rows for review-gates.md", () => {
    assert.equal(DASHBOARD_GATES.length, 8);
    assert.equal(DASHBOARD_GATES[0]?.docGateId, "G1");
    assert.equal(DASHBOARD_GATES[7]?.docGateId, "G8");
  });
});

describe("gates", () => {
  it("treats needs_user as non-passing", () => {
    assert.equal(isGatePassingVerdict("needs_user"), false);
    assert.equal(isGatePassingVerdict("approved_with_changes"), true);
  });

  it("resolves latest decision by gate id and phase", () => {
    const state: ManagedState = {
      schemaVersion: 2,
      project: { name: "t", phase: "requirements", version: "0.1.0", updatedAt: "2026-01-01" },
      tasks: [],
      artifacts: [],
      runs: [],
      risks: [],
      decisions: [
        {
          id: "DEC-G1-requirements-1",
          phase: "requirements",
          title: "G1 Requirements Review",
          decision: "approved",
          rationale: "ok",
          owner: "project-manager",
          createdAt: "2026-01-01",
          active: true
        },
        {
          id: "DEC-G1-requirements-2",
          phase: "requirements",
          title: "G1 Requirements Review",
          decision: "rejected",
          rationale: "no",
          owner: "project-manager",
          createdAt: "2026-01-02",
          active: true
        }
      ]
    };

    assert.equal(resolveGateDecisionStatus(state, "G1", "requirements"), "rejected");
    assert.equal(resolveGateDecisionStatus(state, "G2", "product_design"), "pending");
  });

  it("ignores superseded decisions", () => {
    const state: ManagedState = {
      schemaVersion: 2,
      project: { name: "t", phase: "engineering", version: "0.1.0", updatedAt: "2026-01-01" },
      tasks: [],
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
          active: false
        }
      ]
    };
    assert.equal(resolveGateDecisionStatus(state, "G6", "engineering"), "pending");
  });
});
