import type { ManagedTask, ModelTier, OrchestratorConfig, ProjectPhase } from "./types.js";

export const DEFAULT_TIER_BY_OWNER: Record<string, ModelTier> = {
  "project-manager": "S",
  "requirements-analyst": "L",
  "product-planner": "M",
  "prototype-designer": "M",
  architect: "S",
  frontend: "M",
  backend: "M",
  devops: "M",
  testing: "S",
  delivery: "L"
};

export const DEFAULT_GATE_MODEL_TIER: Record<string, ModelTier> = {
  G1: "S",
  G2: "S",
  G3: "S",
  G4: "S",
  G5: "S",
  G6: "S",
  G7: "S",
  G8: "S"
};

export function resolveTaskModelTier(task: ManagedTask, config: OrchestratorConfig): ModelTier {
  if (task.modelTier) return task.modelTier;

  const owner = task.owner.toLowerCase();
  const byOwner = config.defaultTierByOwner ?? DEFAULT_TIER_BY_OWNER;

  if (byOwner[owner]) return byOwner[owner];

  for (const [key, tier] of Object.entries(byOwner)) {
    if (owner.includes(key) && tier) return tier;
  }

  return "M";
}

export function resolveGateModelTier(gateId: string, config: OrchestratorConfig): ModelTier {
  const map = config.gateModelTier ?? DEFAULT_GATE_MODEL_TIER;
  return map[gateId] ?? "S";
}

export function resolveModelId(config: OrchestratorConfig, tier: ModelTier): string {
  const tiers = config.modelTiers;
  if (tiers?.[tier]) return tiers[tier];
  return config.model;
}

export function gateRequiresProductEvidence(phase: ProjectPhase): boolean {
  return phase === "testing";
}
