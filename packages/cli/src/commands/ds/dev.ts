import { existsSync, watch, type FSWatcher } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { runBuildCommand, type BuildCommandOptions, type BuildCommandResult } from "./build.js";

export const DEV_DEBOUNCE_MS = 120 as const;

const GENERATED_OUTPUT_RE =
  /(?:\.generated\.[^/]+|\.contract\.json|\.tailwind\.css|type\.preload\.json|\/surface\.css|^surface\.css|\/typeset\.css|^typeset\.css)$/i;

/** Returns true if a path is a generated build artifact and must be ignored by `dev` to prevent rebuild loops. */
export function isGeneratedArtifactPath(filePath: string): boolean {
  const norm = filePath.replace(/\\/g, "/");
  return GENERATED_OUTPUT_RE.test(norm);
}

export interface DevCommandOptions extends Omit<BuildCommandOptions, "check" | "dryRun"> {
  readonly debounceMs?: number;
  readonly onBuild?: (result: BuildCommandResult) => void;
  readonly onError?: (err: unknown) => void;
}

export interface DevWatcherHandle {
  readonly initialResult: BuildCommandResult;
  readonly close: () => void;
}

/**
 * Runs an initial build and watches `design-system/**`, resolved local `extends` targets,
 * and local font paths with a `120ms` debounce, ignoring generated outputs.
 */
export async function startDevWatcher(options: DevCommandOptions = {}): Promise<DevWatcherHandle> {
  const cwd = resolve(options.cwd ?? process.cwd());
  const debounceMs = options.debounceMs ?? DEV_DEBOUNCE_MS;

  const initialResult = await runBuildCommand({
    cwd,
    offline: options.offline,
    fetchImpl: options.fetchImpl,
    presetResolver: options.presetResolver,
  });
  options.onBuild?.(initialResult);

  const watchers = new Map<string, FSWatcher>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let closed = false;
  let building = false;
  let pendingRebuild = false;

  const syncWatchers = (watchedFiles: readonly string[]): void => {
    const dirsToWatch = new Set<string>();
    const dsDir = join(cwd, "design-system");
    if (existsSync(dsDir)) {
      dirsToWatch.add(dsDir);
    }
    for (const file of watchedFiles) {
      const parent = dirname(file);
      if (existsSync(parent)) {
        dirsToWatch.add(parent);
      }
    }

    for (const dir of dirsToWatch) {
      if (watchers.has(dir)) continue;
      const watcher = watch(dir, (_eventType, filename) => {
        if (closed) return;
        if (filename && isGeneratedArtifactPath(String(filename))) {
          return;
        }
        scheduleRebuild();
      });
      watchers.set(dir, watcher);
    }
  };

  const executeRebuild = async (): Promise<void> => {
    if (closed) return;
    if (building) {
      pendingRebuild = true;
      return;
    }
    building = true;
    try {
      const nextResult = await runBuildCommand({
        cwd,
        offline: options.offline,
        fetchImpl: options.fetchImpl,
        presetResolver: options.presetResolver,
      });
      syncWatchers(nextResult.watchedFiles);
      options.onBuild?.(nextResult);
    } catch (err) {
      options.onError?.(err);
    } finally {
      building = false;
      if (pendingRebuild && !closed) {
        pendingRebuild = false;
        scheduleRebuild();
      }
    }
  };

  const scheduleRebuild = (): void => {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
    timer = setTimeout(() => {
      timer = undefined;
      void executeRebuild();
    }, debounceMs);
  };

  syncWatchers(initialResult.watchedFiles);

  const close = (): void => {
    closed = true;
    if (timer !== undefined) {
      clearTimeout(timer);
      timer = undefined;
    }
    for (const watcher of watchers.values()) {
      watcher.close();
    }
    watchers.clear();
  };

  return { initialResult, close };
}
