import { existsSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { projectPath } from "./paths.js";

const STALE_LOCK_MS = 5 * 60 * 1000;

interface LockRecord {
  pid: number;
  ts: number;
}

function lockPath(): string {
  return projectPath(".managed-rd/state.json.lock");
}

function readLock(): LockRecord | undefined {
  const path = lockPath();
  if (!existsSync(path)) return undefined;
  try {
    return JSON.parse(readFileSync(path, "utf8")) as LockRecord;
  } catch {
    return undefined;
  }
}

export function acquireStateLock(): void {
  const path = lockPath();
  const existing = readLock();
  if (existing) {
    const age = Date.now() - existing.ts;
    if (age < STALE_LOCK_MS) {
      throw new Error(
        `State is locked (pid ${existing.pid}, ${Math.round(age / 1000)}s ago). Retry later or remove stale ${path}.`
      );
    }
    unlinkSync(path);
  }

  writeFileSync(path, `${JSON.stringify({ pid: process.pid, ts: Date.now() })}\n`);
}

export function releaseStateLock(): void {
  const path = lockPath();
  if (!existsSync(path)) return;
  const existing = readLock();
  if (existing?.pid === process.pid) {
    unlinkSync(path);
  }
}

export function withStateLock<T>(fn: () => T): T {
  acquireStateLock();
  try {
    return fn();
  } finally {
    releaseStateLock();
  }
}

export async function withStateLockAsync<T>(fn: () => Promise<T>): Promise<T> {
  acquireStateLock();
  try {
    return await fn();
  } finally {
    releaseStateLock();
  }
}
