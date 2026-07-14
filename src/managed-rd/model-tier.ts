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
  G5: "S",
  G6: "S",
  G7: "S",
  G8: "S"
};

/** Cursor Task allowlisted primary slugs for session dispatch (distinct from SDK modelTiers). */
export const DEFAULT_SESSION_TASK_MODELS: Record<ModelTier, string> = {
  S: "claude-opus-4-8-thinking-high",
  M: "gemini-3.1-pro",
  L: "composer-2.5-fast"
};

/** Optional alternate Task slugs when primary is unavailable or overloaded. */
export const DEFAULT_SESSION_TASK_ALTERNATES: Record<ModelTier, string[]> = {
  S: ["gpt-5.6-sol-medium"],
  M: ["cursor-grok-4.5-high-fast"],
  L: []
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

/**
 * Resolve Cursor Task `model` slug for session-mode PM dispatch.
 * Prefer `sessionTaskModels`; fall back to DEFAULT_SESSION_TASK_MODELS (not SDK modelTiers).
 */
export function resolveSessionTaskModelId(config: OrchestratorConfig, tier: ModelTier): string {
  const session = config.sessionTaskModels;
  if (session?.[tier]) return session[tier];
  return DEFAULT_SESSION_TASK_MODELS[tier];
}

/** Alternates for a tier (config overrides, else defaults). Primary is not included. */
export function resolveSessionTaskAlternates(config: OrchestratorConfig, tier: ModelTier): string[] {
  const configured = config.sessionTaskAlternates?.[tier];
  if (configured) return [...configured];
  return [...DEFAULT_SESSION_TASK_ALTERNATES[tier]];
}

/** Primary first, then alternates — for PM choice / failover. */
export function resolveSessionTaskModelCandidates(config: OrchestratorConfig, tier: ModelTier): string[] {
  const primary = resolveSessionTaskModelId(config, tier);
  const alts = resolveSessionTaskAlternates(config, tier).filter((id) => id !== primary);
  return [primary, ...alts];
}

export function gateRequiresProductEvidence(phase: ProjectPhase): boolean {
  return phase === "testing";
}
