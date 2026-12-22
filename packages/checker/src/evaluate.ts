import { matchesAnyGlob, normalizePosixPath, type WorkspaceContracts } from "./contracts.js";
import { lexFile } from "./lexer.js";
import { checkColorRules } from "./rules/color.js";
import { checkMotionRules } from "./rules/motion.js";
import { checkShadcnGuardRules } from "./rules/shadcn-guard.js";
import { checkSurfaceRules } from "./rules/surface-spacing.js";
import { checkTypographyRules } from "./rules/typography.js";
import {
  DEFAULT_CHECKER_PROFILE,
  getRuleProfile,
  type CheckerProfile,
  type LexedFile,
  type Violation,
} from "./types.js";

export interface EvaluateOptions {
  readonly warn?: boolean;
  readonly profile?: CheckerProfile;
  readonly source?: string;
}

const QUOTED_SNIPPET_RE = /"([^"]+)"/;

function enrichLocation(v: Violation, sourceLines: readonly string[]): Violation {
  const lineText = sourceLines[v.line - 1];
  if (!lineText) return v;
  const quoted = QUOTED_SNIPPET_RE.exec(v.message)?.[1];
  if (!quoted) return v;
  const idx = lineText.indexOf(quoted);
  if (idx === -1) return v;
  const newlineCount = quoted.split("\n").length - 1;
  return {
    ...v,
    column: idx + 1,
    endLine: v.line + newlineCount,
  };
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

  const profile = options.profile ?? DEFAULT_CHECKER_PROFILE;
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

  const profiled =
    profile === "taste"
      ? raw
      : raw.filter((v) => (v.profile ?? getRuleProfile(v.rule)) === "correctness");

  if (profiled.length === 0) {
    return [];
  }

  const sourceLines = options.source !== undefined ? options.source.split("\n") : undefined;
  return profiled.map((v) => {
    const withLoc = sourceLines && v.column === 1 ? enrichLocation(v, sourceLines) : v;
    const withProfile = withLoc.profile ? withLoc : { ...withLoc, profile: getRuleProfile(v.rule) };
    return options.warn ? { ...withProfile, severity: "warning" as const } : withProfile;
  });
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
  return evaluateLexedFile(lexed, normPath, contracts, { ...options, source });
}
