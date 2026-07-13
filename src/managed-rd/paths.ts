import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";

export interface ProjectMeta {
  slug: string;
  name: string;
  frameworkRoot: string;
  createdAt: string;
}

export interface ProjectRegistryEntry {
  slug: string;
  name: string;
  path: string;
  createdAt: string;
}

export interface ProjectsRegistry {
  version: string;
  defaultProject?: string;
  projects: Record<string, ProjectRegistryEntry>;
}

export interface ProjectResolveOptions {
  project?: string;
  dir?: string;
}

const PROJECT_META = ".managed-rd/project.json";
const REGISTRY_PATH = ".managed-rd/projects-registry.json";
const ACTIVE_PROJECT_PATH = ".managed-rd/active-project";

let projectRoot = process.cwd();

export function getProjectRoot(): string {
  return projectRoot;
}

export function setProjectRoot(root: string): void {
  projectRoot = resolve(root);
}

export function projectPath(...segments: string[]): string {
  return resolve(projectRoot, ...segments);
}

export function findFrameworkRoot(startDir = process.cwd()): string {
  let dir = resolve(startDir);

  for (let depth = 0; depth < 12; depth += 1) {
    if (existsSync(resolve(dir, "src/managed-rd/orchestrator.ts")) || existsSync(resolve(dir, "dist/managed-rd/orchestrator.js"))) {
      return dir;
    }
    if (existsSync(resolve(dir, REGISTRY_PATH))) {
      return dir;
    }
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }

  return resolve(startDir);
}

function readProjectMeta(root: string): ProjectMeta | undefined {
  const metaPath = resolve(root, PROJECT_META);
  if (!existsSync(metaPath)) return undefined;
  return JSON.parse(readFileSync(metaPath, "utf8")) as ProjectMeta;
}

export function isManagedProjectRoot(root: string): boolean {
  return existsSync(resolve(root, PROJECT_META)) || existsSync(resolve(root, ".managed-rd/state.json"));
}

export function detectProjectRootFromCwd(cwd = process.cwd()): string | undefined {
  let dir = resolve(cwd);

  for (let depth = 0; depth < 12; depth += 1) {
    if (isManagedProjectRoot(dir)) return dir;
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }

  return undefined;
}

function loadRegistry(frameworkRoot: string): ProjectsRegistry {
  const registryPath = resolve(frameworkRoot, REGISTRY_PATH);
  if (!existsSync(registryPath)) {
    return { version: "1", projects: {} };
  }
  return JSON.parse(readFileSync(registryPath, "utf8")) as ProjectsRegistry;
}

function saveRegistry(frameworkRoot: string, registry: ProjectsRegistry): void {
  const registryPath = resolve(frameworkRoot, REGISTRY_PATH);
  mkdirSync(dirname(registryPath), { recursive: true });
  writeFileSync(registryPath, `${JSON.stringify(registry, null, 2)}\n`);
}

function readActiveProjectSlug(frameworkRoot: string): string | undefined {
  const activePath = resolve(frameworkRoot, ACTIVE_PROJECT_PATH);
  if (!existsSync(activePath)) return undefined;
  const slug = readFileSync(activePath, "utf8").trim();
  return slug || undefined;
}

export function resolveProjectRoot(options: ProjectResolveOptions, cwd = process.cwd()): string {
  if (options.dir) {
    const dirRoot = resolve(cwd, options.dir);
    if (!isManagedProjectRoot(dirRoot)) {
      throw new Error(`Not a managed R&D project directory: ${dirRoot}`);
    }
    return dirRoot;
  }

  const frameworkRoot = findFrameworkRoot(cwd);

  if (options.project) {
    const registry = loadRegistry(frameworkRoot);
    const entry = registry.projects[options.project];
    if (entry) {
      return resolve(frameworkRoot, entry.path);
    }

    const fallback = resolve(frameworkRoot, "projects", options.project);
    if (isManagedProjectRoot(fallback)) return fallback;

    throw new Error(
      `Unknown project "${options.project}". Run: npm run rd:list`
    );
  }

  const detected = detectProjectRootFromCwd(cwd);
  if (detected) return detected;

  const activeSlug = readActiveProjectSlug(frameworkRoot);
  if (activeSlug) {
    const registry = loadRegistry(frameworkRoot);
    const entry = registry.projects[activeSlug];
    if (entry) {
      return resolve(frameworkRoot, entry.path);
    }
  }

  if (isManagedProjectRoot(cwd)) return resolve(cwd);

  return resolve(cwd);
}

export function registerProject(
  frameworkRoot: string,
  slug: string,
  name: string,
  projectDir: string
): void {
  const registry = loadRegistry(frameworkRoot);
  const relPath = relative(frameworkRoot, projectDir).split("\\").join("/");

  registry.projects[slug] = {
    slug,
    name,
    path: relPath,
    createdAt: new Date().toISOString()
  };
  registry.defaultProject = slug;
  saveRegistry(frameworkRoot, registry);

  mkdirSync(resolve(frameworkRoot, ".managed-rd"), { recursive: true });
  writeFileSync(resolve(frameworkRoot, ACTIVE_PROJECT_PATH), `${slug}\n`);
}

export function setActiveProject(frameworkRoot: string, slug: string): void {
  const registry = loadRegistry(frameworkRoot);
  if (!registry.projects[slug]) {
    throw new Error(`Unknown project "${slug}". Run: npm run rd:list`);
  }
  registry.defaultProject = slug;
  saveRegistry(frameworkRoot, registry);
  writeFileSync(resolve(frameworkRoot, ACTIVE_PROJECT_PATH), `${slug}\n`);
}

export function listProjects(frameworkRoot: string): ProjectRegistryEntry[] {
  const registry = loadRegistry(frameworkRoot);
  return Object.values(registry.projects).sort((a, b) => a.slug.localeCompare(b.slug));
}

export function writeProjectMeta(projectDir: string, meta: ProjectMeta): void {
  const metaPath = resolve(projectDir, PROJECT_META);
  mkdirSync(dirname(metaPath), { recursive: true });
  writeFileSync(metaPath, `${JSON.stringify(meta, null, 2)}\n`);
}

export function readProjectMetaFromRoot(projectDir: string): ProjectMeta | undefined {
  return readProjectMeta(projectDir);
}

export function defaultProjectsDir(frameworkRoot: string): string {
  return resolve(frameworkRoot, "projects");
}

export function slugifyProjectName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48) || "project";
}
