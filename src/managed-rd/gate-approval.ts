import { nowIso } from "./state.js";
import type { GateVerdict, ManagedDecision, ManagedState, ProjectPhase } from "./types.js";
import { isActivePassingDecision } from "./rework.js";

export interface GateApprovalInput {
  gateId: string;
  phase: ProjectPhase;
  verdict: GateVerdict;
  rationale: string;
  owner?: string;
}

export function approveGate(state: ManagedState, input: GateApprovalInput): ManagedDecision {
  const allowed: GateVerdict[] = ["approved", "approved_with_changes", "rejected"];
  if (!allowed.includes(input.verdict)) {
    throw new Error(`Invalid verdict for manual approval: ${input.verdict}. Use approved | approved_with_changes | rejected.`);
  }

  const decision: ManagedDecision = {
    id: `DEC-${input.gateId}-${input.phase}-manual-${Date.now()}`,
    phase: input.phase,
    title: `${input.gateId} Manual Review`,
    decision: input.verdict,
    rationale: `[manual approval] ${input.rationale}`,
    owner: input.owner ?? "user",
    createdAt: nowIso(),
    active: true
  };

  state.decisions.push(decision);

  state.gateStatus = state.gateStatus ?? {};
  state.gateStatus[input.gateId] = input.verdict;

  if (state.pipeline?.status === "blocked" && state.pipeline.blockedReason?.includes(input.gateId)) {
    if (input.verdict === "approved" || input.verdict === "approved_with_changes") {
      state.pipeline.status = "idle";
      state.pipeline.blockedReason = undefined;
    }
  }

  return decision;
}

export function listBlockedGates(state: ManagedState): Array<{ gateId: string; phase: ProjectPhase; decision: string }> {
  return state.decisions
    .filter((d) => d.active !== false && d.decision === "needs_user")
    .map((d) => ({
      gateId: d.title.split(" ")[0] ?? "unknown",
      phase: d.phase,
      decision: d.decision
    }));
}

export function hasPassingGateDecision(state: ManagedState, gateId: string, phase: ProjectPhase): boolean {
  return state.decisions.some(
    (d) =>
      d.phase === phase &&
      d.title.startsWith(`${gateId} `) &&
      d.active !== false &&
      isActivePassingDecision(d)
  );
}
