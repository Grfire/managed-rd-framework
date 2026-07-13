import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { relative, resolve } from "node:path";
import {
  defaultProjectsDir,
  findFrameworkRoot,
  listProjects,
  registerProject,
  setProjectRoot,
  slugifyProjectName,
  writeProjectMeta
} from "./paths.js";
import { createInitialState, defaultConfig, nowIso, saveState } from "./state.js";
import type { OrchestratorConfig } from "./types.js";

export interface NewProjectOptions {
  name: string;
  slug?: string;
  dir?: string;
  brief?: string;
}

import { scaffoldArtifactDirs } from "./project-scaffold.js";

function writeProjectReadme(projectRoot: string, name: string, slug: string): void {
  const content = [
    `# ${name}`,
    "",
    "Managed R&D project workspace.",
    "",
    "## Quick Start",
    "",
    "From the **framework root**:",
    "",
    "```bash",
    `npm run rd:use -- --project ${slug}`,
    `npm run rd:intake -- --project ${slug} --brief "Describe your product here"`,
    `npm run rd:pipeline -- --project ${slug} --execute`,
    "```",
    "",
    "Or open this folder as the Cursor workspace.",
    "",
    "Templates live in the framework `docs/templates/` — not copied here.",
    ""
  ].join("\n");

  writeFileSync(resolve(projectRoot, "README.md"), content);
}

function writeSampleBrief(projectRoot: string, name: string, brief?: string): void {
  const examplesDir = resolve(projectRoot, ".managed-rd/examples");
  mkdirSync(examplesDir, { recursive: true });

  const sample = brief?.trim() || [
    `# Brief: ${name}`,
    "",
    "Describe the business goal, users, core features, constraints, and non-goals.",
    ""
  ].join("\n");

  writeFileSync(resolve(examplesDir, "brief.md"), `${sample}\n`);
}

export function createNewProject(options: NewProjectOptions, config: OrchestratorConfig = defaultConfig): string {
  const frameworkRoot = findFrameworkRoot();
  const slug = options.slug?.trim() || slugifyProjectName(options.name);
  const projectRoot = options.dir
    ? resolve(process.cwd(), options.dir)
    : resolve(defaultProjectsDir(frameworkRoot), slug);

  if (existsSync(resolve(projectRoot, ".managed-rd/project.json"))) {
    throw new Error(`Project already exists: ${projectRoot}`);
  }

  mkdirSync(projectRoot, { recursive: true });
  mkdirSync(resolve(projectRoot, "docs"), { recursive: true });
  mkdirSync(resolve(projectRoot, "src"), { recursive: true });
  mkdirSync(resolve(projectRoot, ".managed-rd/logs"), { recursive: true });
  mkdirSync(resolve(projectRoot, ".managed-rd/runs"), { recursive: true });
  mkdirSync(resolve(projectRoot, ".managed-rd/dashboard"), { recursive: true });
  mkdirSync(resolve(projectRoot, ".managed-rd/intake"), { recursive: true });
  mkdirSync(resolve(projectRoot, ".managed-rd/examples"), { recursive: true });

  scaffoldArtifactDirs(projectRoot);
  writeProjectReadme(projectRoot, options.name, slug);
  writeSampleBrief(projectRoot, options.name, options.brief);

  const frameworkRel = relative(frameworkRoot, projectRoot).split("\\").join("/");
  writeProjectMeta(projectRoot, {
    slug,
    name: options.name,
    frameworkRoot: frameworkRel.startsWith("..") ? frameworkRel : "../..",
    createdAt: nowIso()
  });

  writeFileSync(
    resolve(projectRoot, ".managed-rd/orchestrator.config.json"),
    `${JSON.stringify(defaultConfig, null, 2)}\n`
  );

  setProjectRoot(projectRoot);
  const state = createInitialState(options.name);
  saveState(state, defaultConfig);

  registerProject(frameworkRoot, slug, options.name, projectRoot);

  console.log(`Created managed R&D project "${options.name}"`);
  console.log(`  slug: ${slug}`);
  console.log(`  path: ${projectRoot}`);
  console.log(`  active: yes`);
  console.log("");
  console.log("Next steps:");
  console.log(`  npm run rd:intake -- --project ${slug} --file projects/${slug}/.managed-rd/examples/brief.md`);
  console.log(`  npm run rd:pipeline -- --project ${slug} --execute`);

  return projectRoot;
}

export function printProjectList(): void {
  const frameworkRoot = findFrameworkRoot();
  const activePath = resolve(frameworkRoot, ".managed-rd/active-project");
  const active = existsSync(activePath) ? readFileSync(activePath, "utf8").trim() : undefined;
  const projects = listProjects(frameworkRoot);

  if (projects.length === 0) {
    console.log("No projects registered. Create one:");
    console.log('  npm run rd:new -- --name "My Product"');
    return;
  }

  console.log(`Framework root: ${frameworkRoot}`);
  console.log(`Projects (${projects.length}):`);
  for (const project of projects) {
    const marker = project.slug === active ? " *" : "";
    console.log(`  ${project.slug}${marker}  ${project.name}`);
    console.log(`           ${resolve(frameworkRoot, project.path)}`);
  }
  console.log("\n* = active default project");
}
