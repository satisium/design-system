import { existsSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { performance } from "node:perf_hooks";
import {
  compileColor,
  compileMotion,
  compileSurface,
  compileSurfaceV2,
  compileType,
  compileTypeset,
  DesignSystemError,
  isSurfaceV2Config,
  mergeConfigChain,
  type CompileResult,
  type Diagnostic,
  type ResolvedColorChain,
  type ResolvedMotionChain,
  type ResolvedTypeChain,
  type SocketName,
  type SurfaceConfig,
  type SurfaceV2Config,
  type TypeConfig,
} from "@satisium/design-core";
import { atomicWriteFile } from "../../lib/atomic-write.js";
import {
  discoverSocketConfigs,
  loadSocketConfigChain,
  nodeWoff2Decompressor,
  type FetchLike,
  type NamedPresetResolver,
} from "../../lib/config-loader.js";
import { CliError, type CliExitCode } from "../../lib/errors.js";

export interface BuildCommandOptions {
  readonly cwd?: string;
  readonly dryRun?: boolean;
  readonly check?: boolean;
  readonly json?: boolean;
  readonly silent?: boolean;
  readonly offline?: boolean;
  readonly fetchImpl?: FetchLike;
  readonly presetResolver?: NamedPresetResolver;
}

export interface BuildFileStatus {
  readonly path: string;
  readonly status: "written" | "unchanged" | "drifted" | "would-write";
}

export interface BuildCommandResult {
  readonly ok: boolean;
  readonly exitCode: CliExitCode;
  readonly cwd: string;
  readonly outRoot: string;
  readonly sockets: readonly SocketName[];
  readonly files: readonly BuildFileStatus[];
  readonly driftedFiles: readonly string[];
  readonly diagnostics: readonly Diagnostic[];
  readonly watchedFiles: readonly string[];
  readonly elapsedMs: number;
}

/**
 * Resolves the output root directory: `<cwd>/src` when a `src/` directory exists,
 * otherwise `<cwd>` (matching `styles/*` vs `src/styles/*` dual-layout convention).
 */
export function resolveOutputRoot(cwd: string): string {
  const absCwd = resolve(cwd);
  const srcDir = join(absCwd, "src");
  if (existsSync(srcDir) && statSync(srcDir).isDirectory()) {
    return srcDir;
  }
  return absCwd;
}

/**
 * Compiles all discovered `design-system/{surface,color,type,motion}.config.*` files
 * using pure-JS `jiti` + `@satisium/design-core`, with atomic writes, `--dry-run`, and `--check` (exit 2 on drift).
 */
export async function runBuildCommand(
  options: BuildCommandOptions = {},
): Promise<BuildCommandResult> {
  const startMs = performance.now();
  const cwd = resolve(options.cwd ?? process.cwd());
  const outRoot = resolveOutputRoot(cwd);
  const discovered = discoverSocketConfigs(cwd);

  if (discovered.length === 0) {
    throw new CliError(
      1,
      "NO_CONFIGS_FOUND",
      `No design-system/*.config.ts files found under "${join(cwd, "design-system")}".`,
      cwd,
    );
  }

  const sockets: SocketName[] = [];
  const virtualOutputs = new Map<string, string>();
  const diagnostics: Diagnostic[] = [];
  const watchedSet = new Set<string>();

  for (const entry of discovered) {
    const loaded = await loadSocketConfigChain(entry.socket, entry.entryPath, {
      cwd,
      offline: options.offline,
      fetchImpl: options.fetchImpl,
      presetResolver: options.presetResolver,
    });

    sockets.push(entry.socket);
    for (const wf of loaded.watchedFiles) {
      watchedSet.add(wf);
    }

    let compiled: CompileResult<unknown>;
    let extraFiles: Readonly<Record<string, string>> | undefined;
    try {
      if (entry.socket === "surface") {
        const mergedSurface = mergeConfigChain<Record<string, unknown>>(
          loaded.chain as ReadonlyArray<Record<string, unknown>>,
        );
        if (isSurfaceV2Config(mergedSurface)) {
          compiled = compileSurfaceV2(mergedSurface as SurfaceV2Config);
        } else {
          compiled = compileSurface(loaded.chain as ReadonlyArray<SurfaceConfig>);
        }
      } else if (entry.socket === "color") {
        compiled = compileColor(loaded.chain as ResolvedColorChain);
      } else if (entry.socket === "type") {
        compiled = compileType(
          loaded.chain as ResolvedTypeChain,
          loaded.fontBuffers,
          nodeWoff2Decompressor,
        );
        const mergedType = mergeConfigChain<Record<string, unknown>>(
          loaded.chain as ReadonlyArray<Record<string, unknown>>,
        );
        const typesetCompiled = compileTypeset(mergedType as Partial<TypeConfig>);
        if (Object.keys(typesetCompiled.files).length > 0) {
          extraFiles = typesetCompiled.files;
        }
      } else {
        compiled = compileMotion(loaded.chain as ResolvedMotionChain);
      }
    } catch (err) {
      if (err instanceof DesignSystemError) {
        throw new CliError(2, err.code, err.message, err.path ?? entry.entryPath);
      }
      throw err;
    }

    diagnostics.push(...compiled.diagnostics);
    for (const [relPath, content] of Object.entries(compiled.files)) {
      virtualOutputs.set(relPath, content);
    }
    if (extraFiles) {
      for (const [relPath, content] of Object.entries(extraFiles)) {
        virtualOutputs.set(relPath, content);
      }
    }
  }

  const sortedPaths = Array.from(virtualOutputs.keys()).sort();
  const files: BuildFileStatus[] = [];
  const driftedFiles: string[] = [];

  for (const relPath of sortedPaths) {
    const expectedContent = virtualOutputs.get(relPath)!;
    const absTarget = join(outRoot, relPath);
    const displayPath = outRoot === cwd ? relPath : `src/${relPath}`;

    const exists = existsSync(absTarget) && statSync(absTarget).isFile();
    const currentContent = exists ? readFileSync(absTarget, "utf8") : undefined;
    const isSame = currentContent === expectedContent;

    if (options.check) {
      if (isSame) {
        files.push({ path: displayPath, status: "unchanged" });
      } else {
        files.push({ path: displayPath, status: "drifted" });
        driftedFiles.push(displayPath);
      }
      continue;
    }

    if (options.dryRun) {
      files.push({ path: displayPath, status: isSame ? "unchanged" : "would-write" });
      continue;
    }

    if (isSame) {
      files.push({ path: displayPath, status: "unchanged" });
    } else {
      await atomicWriteFile(absTarget, expectedContent);
      files.push({ path: displayPath, status: "written" });
    }
  }

  const elapsedMs = Math.round((performance.now() - startMs) * 100) / 100;
  const hasDrift = options.check === true && driftedFiles.length > 0;

  return {
    ok: !hasDrift,
    exitCode: hasDrift ? 2 : 0,
    cwd,
    outRoot,
    sockets,
    files,
    driftedFiles,
    diagnostics,
    watchedFiles: Array.from(watchedSet).sort(),
    elapsedMs,
  };
}
