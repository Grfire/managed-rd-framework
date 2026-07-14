import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  DEFAULT_SESSION_TASK_ALTERNATES,
  DEFAULT_SESSION_TASK_MODELS,
  resolveSessionTaskAlternates,
  resolveSessionTaskModelCandidates,
  resolveSessionTaskModelId,
  resolveTaskModelTier
} from "./model-tier.js";
import type { ManagedTask, OrchestratorConfig } from "./types.js";
import { defaultConfig } from "./state.js";

describe("session Task model mapping", () => {
  it("maps S/M/L to primary session Task slugs", () => {
    assert.equal(resolveSessionTaskModelId(defaultConfig, "S"), "claude-opus-4-8-thinking-high");
    assert.equal(resolveSessionTaskModelId(defaultConfig, "M"), "gemini-3.1-pro");
    assert.equal(resolveSessionTaskModelId(defaultConfig, "L"), "composer-2.5-fast");
  });

  it("exposes alternates for S and M", () => {
    assert.deepEqual(resolveSessionTaskAlternates(defaultConfig, "S"), ["gpt-5.6-sol-medium"]);
    assert.deepEqual(resolveSessionTaskAlternates(defaultConfig, "M"), ["cursor-grok-4.5-high-fast"]);
    assert.deepEqual(resolveSessionTaskAlternates(defaultConfig, "L"), []);
    assert.deepEqual(resolveSessionTaskModelCandidates(defaultConfig, "S"), [
      "claude-opus-4-8-thinking-high",
      "gpt-5.6-sol-medium"
    ]);
  });

  it("honors sessionTaskModels and alternates overrides", () => {
    const config: OrchestratorConfig = {
      ...defaultConfig,
      sessionTaskModels: {
        ...DEFAULT_SESSION_TASK_MODELS,
        M: "gpt-5.6-terra-medium"
      },
      sessionTaskAlternates: {
        ...DEFAULT_SESSION_TASK_ALTERNATES,
        M: ["cursor-grok-4.5-high-fast"]
      }
    };
    assert.equal(resolveSessionTaskModelId(config, "M"), "gpt-5.6-terra-medium");
    assert.deepEqual(resolveSessionTaskModelCandidates(config, "M"), [
      "gpt-5.6-terra-medium",
      "cursor-grok-4.5-high-fast"
    ]);
  });

  it("resolves requirements-analyst to L then session L slug", () => {
    const task = {
      id: "TASK-REQ-001",
      owner: "requirements-analyst",
      title: "Analyze",
      phase: "requirements",
      status: "ready",
      priority: "P0",
      dependencies: [],
      inputs: [],
      outputs: [],
      acceptanceCriteria: [],
      constraints: [],
      wwh: { what: "x", where: "y", how: "z" },
      retryLimit: 1,
      retryCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    } as ManagedTask;

    const tier = resolveTaskModelTier(task, defaultConfig);
    assert.equal(tier, "L");
    assert.equal(resolveSessionTaskModelId(defaultConfig, tier), "composer-2.5-fast");
  });

  it("does not use SDK modelTiers for session Task resolution", () => {
    const config: OrchestratorConfig = {
      ...defaultConfig,
      modelTiers: {
        S: "sdk-only-s",
        M: "composer-2.5",
        L: "composer-2.5-fast"
      },
      sessionTaskModels: undefined,
      sessionTaskAlternates: undefined
    };
    assert.equal(resolveSessionTaskModelId(config, "S"), DEFAULT_SESSION_TASK_MODELS.S);
    assert.notEqual(resolveSessionTaskModelId(config, "S"), "sdk-only-s");
  });
});
