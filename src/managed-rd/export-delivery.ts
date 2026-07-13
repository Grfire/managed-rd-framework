import { createHash } from "node:crypto";
import { execSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, resolve } from "node:path";
import { projectPath } from "./paths.js";
import { nowIso } from "./state.js";

export const DELIVERY_EXPORT_MANIFEST = ".managed-rd/delivery-export-manifest.json";

export type DeliveryExportFormat = "docx" | "pdf";

export interface DeliveryExportSource {
  source: string;
  baseName: string;
}

export interface DeliveryExportRecord {
  source: string;
  format: DeliveryExportFormat;
  path: string;
  sha256: string;
  bytes: number;
}

export interface DeliveryExportManifest {
  exportedAt: string;
  pandocVersion?: string;
  outDir: string;
  files: DeliveryExportRecord[];
}

export const DEFAULT_DELIVERY_SOURCES: DeliveryExportSource[] = [
  { source: "docs/05-delivery/delivery-checklist-filled.md", baseName: "delivery-checklist" },
  { source: "docs/05-delivery/docx-export-outline-filled.md", baseName: "delivery-docx-outline" },
  { source: "docs/05-delivery/pdf-export-outline-filled.md", baseName: "delivery-pdf-outline" }
];

export interface ExportDeliveryOptions {
  formats?: DeliveryExportFormat[];
  outDir?: string;
  sources?: DeliveryExportSource[];
  dryRun?: boolean;
}

export interface ExportDeliveryResult {
  manifest: DeliveryExportManifest;
  exported: DeliveryExportRecord[];
  skipped: string[];
}

function sha256File(absolutePath: string): { sha256: string; bytes: number } {
  const buffer = readFileSync(absolutePath);
  return {
    sha256: createHash("sha256").update(buffer).digest("hex"),
    bytes: buffer.length
  };
}

export function resolvePandocPath(): string | undefined {
  try {
    const result = execSync("command -v pandoc", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
    return result || undefined;
  } catch {
    return undefined;
  }
}

export function readPandocVersion(): string | undefined {
  try {
    const firstLine = execSync("pandoc --version", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] })
      .split("\n")[0]
      ?.trim();
    return firstLine || undefined;
  } catch {
    return undefined;
  }
}

export function manifestPath(): string {
  return projectPath(DELIVERY_EXPORT_MANIFEST);
}

export function loadExportManifest(): DeliveryExportManifest | undefined {
  const absolute = manifestPath();
  if (!existsSync(absolute)) return undefined;
  return JSON.parse(readFileSync(absolute, "utf8")) as DeliveryExportManifest;
}

export function saveExportManifest(manifest: DeliveryExportManifest): string {
  const absolute = manifestPath();
  mkdirSync(dirname(absolute), { recursive: true });
  writeFileSync(absolute, `${JSON.stringify(manifest, null, 2)}\n`);
  return absolute;
}

function runPandoc(sourceAbs: string, outAbs: string, format: DeliveryExportFormat): void {
  const args =
    format === "pdf"
      ? [`"${sourceAbs}"`, "-o", `"${outAbs}"`, "--pdf-engine=pdflatex"]
      : [`"${sourceAbs}"`, "-o", `"${outAbs}"`];

  execSync(`pandoc ${args.join(" ")}`, {
    stdio: "inherit",
    shell: "/bin/bash"
  });
}

export function exportDelivery(options: ExportDeliveryOptions = {}): ExportDeliveryResult {
  const formats = options.formats ?? ["docx", "pdf"];
  const outDirRel = options.outDir ?? "docs/05-delivery/exports";
  const sources = options.sources ?? DEFAULT_DELIVERY_SOURCES;
  const outDirAbs = projectPath(outDirRel);
  const skipped: string[] = [];
  const exported: DeliveryExportRecord[] = [];

  if (!options.dryRun && !resolvePandocPath()) {
    throw new Error(
      "Pandoc not found. Install with: brew install pandoc (macOS) or apt install pandoc. Or pass --dry-run to validate sources only."
    );
  }

  mkdirSync(outDirAbs, { recursive: true });

  for (const entry of sources) {
    const sourceAbs = projectPath(entry.source);
    if (!existsSync(sourceAbs)) {
      skipped.push(`missing source: ${entry.source}`);
      continue;
    }
    if (readFileSync(sourceAbs, "utf8").trim().length < 80) {
      skipped.push(`source too short: ${entry.source}`);
      continue;
    }

    for (const format of formats) {
      const outRel = `${outDirRel}/${entry.baseName}.${format}`;
      const outAbs = resolve(outDirAbs, `${entry.baseName}.${format}`);

      if (options.dryRun) {
        exported.push({
          source: entry.source,
          format,
          path: outRel,
          sha256: "dry-run",
          bytes: 0
        });
        continue;
      }

      try {
        runPandoc(sourceAbs, outAbs, format);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        if (format === "pdf") {
          skipped.push(`pdf export failed for ${entry.source} (${message}); docx may still succeed`);
          continue;
        }
        throw error;
      }

      if (!existsSync(outAbs)) {
        skipped.push(`export missing output: ${outRel}`);
        continue;
      }

      const { sha256, bytes } = sha256File(outAbs);
      exported.push({ source: entry.source, format, path: outRel, sha256, bytes });
    }
  }

  const manifest: DeliveryExportManifest = {
    exportedAt: nowIso(),
    pandocVersion: options.dryRun ? undefined : readPandocVersion(),
    outDir: outDirRel,
    files: exported
  };

  if (!options.dryRun && exported.length > 0) {
    saveExportManifest(manifest);
  }

  return { manifest, exported, skipped };
}

export interface DeliveryExportValidation {
  ok: boolean;
  issues: string[];
}

export function validateDeliveryExports(manifest = loadExportManifest()): DeliveryExportValidation {
  const issues: string[] = [];

  if (!manifest) {
    issues.push(`Missing export manifest at ${DELIVERY_EXPORT_MANIFEST}. Run: npm run rd:export-delivery`);
    return { ok: false, issues };
  }

  const requiredFormats: DeliveryExportFormat[] = ["docx", "pdf"];
  const checklistExports = manifest.files.filter((f) => f.source.includes("delivery-checklist-filled"));

  if (checklistExports.length === 0) {
    issues.push("Manifest has no exports from delivery-checklist-filled.md");
  }

  for (const format of requiredFormats) {
    if (!checklistExports.some((f) => f.format === format)) {
      issues.push(`Missing delivery-checklist export format: ${format}`);
    }
  }

  for (const record of manifest.files) {
    const absolute = projectPath(record.path);
    if (!existsSync(absolute)) {
      issues.push(`Export file missing: ${record.path}`);
      continue;
    }

    const { sha256, bytes } = sha256File(absolute);
    if (bytes < 100) {
      issues.push(`Export file too small: ${record.path}`);
    }
    if (record.sha256 !== "dry-run" && record.sha256 !== sha256) {
      issues.push(`Export hash mismatch: ${record.path} (manifest stale — re-run rd:export-delivery)`);
    }
  }

  return { ok: issues.length === 0, issues };
}
