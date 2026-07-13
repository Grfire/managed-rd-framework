import { existsSync, readFileSync } from "node:fs";
import { projectPath } from "./paths.js";
import type { ManagedDecision, ManagedState } from "./types.js";

export interface ContextBundle {
  requirementsSummary: string[];
  recentDecisions: string[];
  architectureNotes: string[];
  activeIteration?: string;
}

const CONTEXT_FILES = {
  requirements: "docs/02-product/requirements-analysis.md",
  prd: "docs/02-product/prd.md",
  adr: "docs/03-architecture/arch-decision-record.md",
  arch: "docs/03-architecture/architecture-design.md"
} as const;

function readSnippet(relativePath: string, maxLines = 40): string[] {
  const absolute = projectPath(relativePath);
  if (!existsSync(absolute)) return [];

  const lines = readFileSync(absolute, "utf8").split("\n");
  const header = [`--- ${relativePath} (excerpt) ---`];
  const body = lines.slice(0, maxLines).map((line) => line.trimEnd());
  return [...header, ...body, ""];
}

function formatDecision(decision: ManagedDecision): string {
  return `- [${decision.phase}] ${decision.title}: ${decision.decision} — ${decision.rationale.slice(0, 120)}`;
}

export function buildContextBundle(state: ManagedState): ContextBundle {
  const active = state.iterations?.find((r) => r.status === "active");

  const recentDecisions = state.decisions
    .filter((d) => d.active !== false)
    .slice(-6)
    .map(formatDecision);

  return {
    requirementsSummary: [
      ...readSnippet(CONTEXT_FILES.requirements, 30),
      ...readSnippet(CONTEXT_FILES.prd, 20)
    ],
    recentDecisions,
    architectureNotes: [
      ...readSnippet(CONTEXT_FILES.adr, 25),
      ...readSnippet(CONTEXT_FILES.arch, 15)
    ],
    activeIteration: active?.id
  };
}

export function formatContextForPrompt(bundle: ContextBundle): string {
  const lines = ["## Upstream Context (read-only summary)", ""];

  if (bundle.activeIteration) {
    lines.push(`- Active iteration: **${bundle.activeIteration}**`, "");
  }

  if (bundle.recentDecisions.length > 0) {
    lines.push("### Recent gate decisions", ...bundle.recentDecisions, "");
  }

  if (bundle.requirementsSummary.length > 0) {
    lines.push("### Requirements / PRD excerpt", ...bundle.requirementsSummary);
  }

  if (bundle.architectureNotes.length > 0) {
    lines.push("### Architecture / ADR excerpt", ...bundle.architectureNotes);
  }

  lines.push(
    "Use full source files for detail; do not contradict approved upstream decisions without change-impact assessment."
  );

  return lines.join("\n");
}
