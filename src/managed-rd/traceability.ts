import { existsSync, readFileSync } from "node:fs";
import { projectPath } from "./paths.js";

const REQ_ID_PATTERN = /\bREQ-\d{3}\b/g;

export function extractRequirementIds(text: string): string[] {
  const matches = text.match(REQ_ID_PATTERN) ?? [];
  return [...new Set(matches)].sort();
}

export function loadCanonicalRequirementIds(): string[] {
  const path = projectPath("docs/02-product/requirements-analysis.md");
  if (!existsSync(path)) return [];
  return extractRequirementIds(readFileSync(path, "utf8"));
}

export function validateArtifactRequirementRefs(
  artifactPaths: string[],
  canonicalIds: string[]
): string[] {
  if (canonicalIds.length === 0) return [];

  const issues: string[] = [];
  const canonical = new Set(canonicalIds);

  for (const relPath of artifactPaths) {
    const absolute = projectPath(relPath);
    if (!existsSync(absolute)) continue;

    const text = readFileSync(absolute, "utf8");
    const refs = extractRequirementIds(text);
    const unknown = refs.filter((id) => !canonical.has(id));
    if (unknown.length > 0) {
      issues.push(`${relPath}: unknown REQ ids ${unknown.join(", ")}`);
    }
  }

  return issues;
}

export function validateEvidenceRequirementCoverage(
  covered: string[] | undefined,
  missing: string[] | undefined,
  canonicalIds: string[]
): string[] {
  const issues: string[] = [];

  if (missing?.length) {
    issues.push(`requirements_missing: ${missing.join(", ")}`);
  }

  if (canonicalIds.length > 0 && covered?.length) {
    const canonical = new Set(canonicalIds);
    const unknown = covered.filter((id) => !canonical.has(id));
    if (unknown.length > 0) {
      issues.push(`requirements_covered references unknown ids: ${unknown.join(", ")}`);
    }
  }

  return issues;
}
