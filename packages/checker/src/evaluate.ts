import { matchesAnyGlob, normalizePosixPath, type WorkspaceContracts } from "./contracts.js";
import { lexFile } from "./lexer.js";
import { checkColorRules } from "./rules/color.js";
import { checkMotionRules } from "./rules/motion.js";
import { checkShadcnGuardRules } from "./rules/shadcn-guard.js";
import { checkSurfaceRules } from "./rules/surface-spacing.js";
import { checkTypographyRules } from "./rules/typography.js";
import type { LexedFile, Violation } from "./types.js";

export interface EvaluateOptions {
  readonly warn?: boolean;
}

/** Returns true if `relPath` matches any default or sidecar `ignorePaths` glob. */
export function shouldIgnoreFile(relPath: string, contracts: WorkspaceContracts): boolean {
  return matchesAnyGlob(normalizePosixPath(relPath), contracts.ignorePaths);
}

/** Evaluates all active design contract rules against a pre-lexed file. */
export function evaluateLexedFile(
  lexed: LexedFile,
  relPath: string,
  contracts: WorkspaceContracts,
  options: EvaluateOptions = {},
): Violation[] {
  const normPath = normalizePosixPath(relPath);
  if (shouldIgnoreFile(normPath, contracts)) {
    return [];
  }

  const raw: Violation[] = [];

  if (contracts.mode === "guard") {
    raw.push(...checkShadcnGuardRules(lexed, normPath));
  } else {
    if (contracts.color) {
      raw.push(
        ...checkColorRules(lexed, normPath, {
          contract: contracts.color.contract,
          tailwindActive:
            contracts.color.contract.tailwindV4Enabled && contracts.color.tailwindCssPresent,
        }),
      );
    }
    if (contracts.type) {
      raw.push(
        ...checkTypographyRules(lexed, normPath, {
          contract: contracts.type.contract,
          tailwindActive:
            contracts.type.contract.tailwindV4Enabled && contracts.type.tailwindCssPresent,
        }),
      );
    }
    if (contracts.motion) {
      raw.push(
        ...checkMotionRules(lexed, normPath, {
          contract: contracts.motion.contract,
          tailwindActive:
            contracts.motion.contract.tailwindV4Enabled && contracts.motion.tailwindCssPresent,
        }),
      );
    }
    if (contracts.surfaceCssPresent) {
      raw.push(
        ...checkSurfaceRules(lexed, normPath, {
          contract: contracts.surface?.contract,
        }),
      );
    }
  }

  if (options.warn) {
    return raw.map((v) => ({ ...v, severity: "warning" as const }));
  }
  return raw;
}

/** Lexes and evaluates raw source content in one call. */
export function checkSourceFile(
  relPath: string,
  source: string,
  contracts: WorkspaceContracts,
  options: EvaluateOptions = {},
): Violation[] {
  const normPath = normalizePosixPath(relPath);
  if (shouldIgnoreFile(normPath, contracts)) {
    return [];
  }
  const lexed = lexFile(normPath, source);
  return evaluateLexedFile(lexed, normPath, contracts, options);
}
