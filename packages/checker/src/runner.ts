import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { performance } from "node:perf_hooks";
import {
  globToRegExp,
  loadWorkspaceContracts,
  normalizePosixPath,
  type WorkspaceContracts,
} from "./contracts.js";
import { evaluateLexedFile } from "./evaluate.js";
import { classifyFileKind, lexFile } from "./lexer.js";
import type { Violation } from "./types.js";

const PRUNED_DIRS = new Set([
  "node_modules",
  ".git",
  ".next",
  "dist",
  "out",
  "build",
  "coverage",
  ".turbo",
  ".svelte-kit",
  ".astro",
  ".nuxt",
  ".vercel",
  "design-system",
]);

export interface RunCheckerOptions {
  readonly cwd?: string;
  readonly changed?: boolean;
  readonly staged?: boolean;
  readonly warn?: boolean;
}

export interface RunCheckerResult {
  readonly mode: "sidecar" | "guard";
  readonly filesChecked: number;
  readonly elapsedMs: number;
  readonly violations: readonly Violation[];
  readonly exitCode: 0 | 1;
}

function matchesPrecompiled(relPath: string, patterns: readonly RegExp[]): boolean {
  for (let i = 0; i < patterns.length; i++) {
    if (patterns[i]!.test(relPath)) return true;
  }
  return false;
}

function runGitLines(cwd: string, args: readonly string[]): string[] {
  try {
    const out = execFileSync("git", args, {
      cwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
    return out
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map(normalizePosixPath);
  } catch {
    return [];
  }
}

function collectGitFiles(rootDir: string, staged: boolean): string[] {
  const found = new Set<string>();
  if (staged) {
    for (const p of runGitLines(rootDir, [
      "diff",
      "--cached",
      "--name-only",
      "--diff-filter=ACMR",
    ])) {
      found.add(p);
    }
  } else {
    const againstHead = runGitLines(rootDir, ["diff", "--name-only", "--diff-filter=ACMR", "HEAD"]);
    if (againstHead.length > 0) {
      for (const p of againstHead) found.add(p);
    } else {
      for (const p of runGitLines(rootDir, ["diff", "--name-only", "--diff-filter=ACMR"])) {
        found.add(p);
      }
      for (const p of runGitLines(rootDir, [
        "diff",
        "--cached",
        "--name-only",
        "--diff-filter=ACMR",
      ])) {
        found.add(p);
      }
    }
    for (const p of runGitLines(rootDir, ["ls-files", "--others", "--exclude-standard"])) {
      found.add(p);
    }
  }

  return Array.from(found)
    .filter((rel) => {
      if (classifyFileKind(rel) === "unknown") return false;
      const full = join(rootDir, rel);
      return existsSync(full) && statSync(full).isFile();
    })
    .sort();
}

function walkWorkspaceFiles(rootDir: string, ignoreRegexes: readonly RegExp[]): string[] {
  const files: string[] = [];

  const visit = (absDir: string, relPrefix: string): void => {
    const entries = readdirSync(absDir, { withFileTypes: true });
    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i]!;
      const name = entry.name;
      if (entry.isDirectory()) {
        if (PRUNED_DIRS.has(name)) continue;
        const nextRel = relPrefix ? `${relPrefix}/${name}` : name;
        visit(join(absDir, name), nextRel);
        continue;
      }
      if (!entry.isFile()) continue;
      const relPath = relPrefix ? `${relPrefix}/${name}` : name;
      if (relPath === "scripts/check-design-contract.mjs") continue;
      if (classifyFileKind(relPath) === "unknown") continue;
      if (matchesPrecompiled(relPath, ignoreRegexes)) continue;
      files.push(relPath);
    }
  };

  visit(rootDir, "");
  files.sort();
  return files;
}

/**
 * Executes the universal design-contract checker across a workspace directory.
 * Throws `ContractVersionMismatchError` (exitCode 2) if any sidecar declares an unsupported `contractVersion`.
 */
export function runChecker(options: RunCheckerOptions = {}): RunCheckerResult {
  const startMs = performance.now();
  const rootDir = resolve(options.cwd ?? process.cwd());
  const contracts: WorkspaceContracts = loadWorkspaceContracts(rootDir);
  const ignoreRegexes = contracts.ignorePaths.map(globToRegExp);

  let targetFiles: string[];
  if (options.staged || options.changed) {
    targetFiles = collectGitFiles(rootDir, options.staged === true).filter(
      (rel) =>
        rel !== "scripts/check-design-contract.mjs" && !matchesPrecompiled(rel, ignoreRegexes),
    );
  } else {
    targetFiles = walkWorkspaceFiles(rootDir, ignoreRegexes);
  }

  // Pass empty ignorePaths into evaluateLexedFile since targetFiles are already pre-filtered with precompiled regexes
  const fastContracts: WorkspaceContracts = { ...contracts, ignorePaths: [] };
  const violations: Violation[] = [];

  for (let i = 0; i < targetFiles.length; i++) {
    const relPath = targetFiles[i]!;
    const source = readFileSync(join(rootDir, relPath), "utf8");
    const lexed = lexFile(relPath, source);
    const fileViolations = evaluateLexedFile(lexed, relPath, fastContracts, {
      warn: options.warn,
    });
    if (fileViolations.length > 0) {
      violations.push(...fileViolations);
    }
  }

  const elapsedMs = Math.round((performance.now() - startMs) * 100) / 100;
  const hasErrors = violations.some((v) => v.severity === "error");

  return {
    mode: contracts.mode,
    filesChecked: targetFiles.length,
    elapsedMs,
    violations,
    exitCode: hasErrors ? 1 : 0,
  };
}
