import type { PhaseGateDefinition, ProjectPhase } from "./types.js";

/** Canonical gate registry — single source for SDK, dashboard, and docs. */
export interface GateRegistryEntry extends PhaseGateDefinition {
  /** Human label aligned with docs/00-governance/review-gates.md */
  displayName: string;
  /** review-gates.md sections covered when one runtime gate merges multiple doc gates */
  coversDocGates: string[];
  /** Previous review record paths (pre-alignment) for backward compatibility */
  legacyReviewRecordPaths?: string[];
}

export const PHASE_GATES: GateRegistryEntry[] = [
  {
    id: "G1",
    phase: "requirements",
    title: "Requirements Review",
    displayName: "需求评审",
    coversDocGates: ["G1"],
    reviewRecordPath: "docs/02-product/g1-review-record.md",
    checklistPath: "docs/00-governance/review-gates.md",
    nextPhase: "product_design"
  },
  {
    id: "G2",
    phase: "product_design",
    title: "Product Review",
    displayName: "产品评审",
    coversDocGates: ["G2"],
    reviewRecordPath: "docs/02-product/g2-review-record.md",
    checklistPath: "docs/00-governance/review-gates.md",
    nextPhase: "architecture"
  },
  {
    id: "G3",
    phase: "architecture",
    title: "Architecture Review (tech selection + architecture + plan)",
    displayName: "技术选型与架构评审",
    coversDocGates: ["G3", "G4"],
    reviewRecordPath: "docs/03-architecture/g3-review-record.md",
    checklistPath: "docs/00-governance/review-gates.md",
    nextPhase: "detailed_design"
  },
  {
    id: "G5",
    phase: "detailed_design",
    title: "Detailed Design Review",
    displayName: "详细设计评审",
    coversDocGates: ["G5"],
    reviewRecordPath: "docs/04-engineering/g5-review-record.md",
    legacyReviewRecordPaths: [],
    checklistPath: "docs/00-governance/review-gates.md",
    nextPhase: "engineering"
  },
  {
    id: "G6",
    phase: "engineering",
    title: "Code Review Gate",
    displayName: "Code Review",
    coversDocGates: ["G6"],
    reviewRecordPath: "docs/04-engineering/g6-review-record.md",
    checklistPath: "docs/00-governance/review-gates.md",
    nextPhase: "testing"
  },
  {
    id: "G7",
    phase: "testing",
    title: "Test Release Gate",
    displayName: "测试放行",
    coversDocGates: ["G7"],
    reviewRecordPath: "docs/04-engineering/g7-review-record.md",
    checklistPath: "docs/00-governance/review-gates.md",
    nextPhase: "release"
  },
  {
    id: "G8",
    phase: "release",
    title: "Release Review",
    displayName: "Release 评审",
    coversDocGates: ["G8"],
    reviewRecordPath: "docs/04-engineering/g8-release-review-record.md",
    checklistPath: "docs/00-governance/review-gates.md",
    nextPhase: "delivery"
  },
  {
    id: "G8",
    phase: "delivery",
    title: "Delivery Review",
    displayName: "交付评审",
    coversDocGates: ["G8"],
    reviewRecordPath: "docs/05-delivery/g8-delivery-review-record.md",
    checklistPath: "docs/05-delivery/delivery-checklist.md",
    nextPhase: "completed"
  }
];

/** Dashboard rows aligned with review-gates.md (G1–G8). */
export interface DashboardGateRow {
  docGateId: string;
  displayName: string;
  /** Runtime gate id + phase used to resolve decisions */
  resolveFrom: Array<{ gateId: string; phase: ProjectPhase }>;
}

export const DASHBOARD_GATES: DashboardGateRow[] = [
  { docGateId: "G1", displayName: "需求评审", resolveFrom: [{ gateId: "G1", phase: "requirements" }] },
  { docGateId: "G2", displayName: "产品评审", resolveFrom: [{ gateId: "G2", phase: "product_design" }] },
  { docGateId: "G3", displayName: "技术选型评审", resolveFrom: [{ gateId: "G3", phase: "architecture" }] },
  { docGateId: "G4", displayName: "架构评审", resolveFrom: [{ gateId: "G3", phase: "architecture" }] },
  { docGateId: "G5", displayName: "详细设计评审", resolveFrom: [{ gateId: "G5", phase: "detailed_design" }] },
  { docGateId: "G6", displayName: "Code Review", resolveFrom: [{ gateId: "G6", phase: "engineering" }] },
  { docGateId: "G7", displayName: "测试放行", resolveFrom: [{ gateId: "G7", phase: "testing" }] },
  {
    docGateId: "G8",
    displayName: "Release 与交付",
    resolveFrom: [
      { gateId: "G8", phase: "release" },
      { gateId: "G8", phase: "delivery" }
    ]
  }
];

export function gateForPhase(phase: ProjectPhase): GateRegistryEntry | undefined {
  return PHASE_GATES.find((gate) => gate.phase === phase);
}

export function allReviewRecordPaths(entry: GateRegistryEntry): string[] {
  return [entry.reviewRecordPath, ...(entry.legacyReviewRecordPaths ?? [])];
}
