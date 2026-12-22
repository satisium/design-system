import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { GUARD_UPGRADE_HINT } from "./branding.js";

export const SUPPORTED_CONTRACT_VERSION = 1 as const;

export const DEFAULT_CHECKER_IGNORE_PATHS: readonly string[] = [
  "**/node_modules/**",
  "**/.git/**",
  "**/.next/**",
  "**/dist/**",
  "**/out/**",
  "**/build/**",
  "**/coverage/**",
  "**/emails/**",
  "**/opengraph-image.*",
  "**/*.test.*",
  "**/*.spec.*",
  "design-system/**",
  "styles/*/*.generated.*",
  "src/styles/*/*.generated.*",
  "styles/*/*.tailwind.css",
  "src/styles/*/*.tailwind.css",
  "styles/*/*.contract.json",
  "src/styles/*/*.contract.json",
  "styles/*/*.preload.json",
  "src/styles/*/*.preload.json",
  "styles/surface.css",
  "src/styles/surface.css",
  "styles/typeset.css",
  "src/styles/typeset.css",
];

export interface ColorScopeContract {
  readonly paths: readonly string[];
  readonly exclusiveTokens: readonly string[];
}

export interface ColorSidecarContract {
  readonly contractVersion: number;
  readonly socket: "color";
  readonly specVersion: string;
  readonly standard: string;
  readonly modes: readonly string[];
  readonly invertEnabled: boolean;
  readonly tailwindV4Enabled: boolean;
  readonly allowBlackWhiteScrims: boolean;
  readonly scopes: Readonly<Record<string, ColorScopeContract>>;
  readonly ignorePaths: readonly string[];
}

export interface TypeScopeContract {
  readonly paths: readonly string[];
  readonly exclusiveRoles: readonly string[];
}

export interface TypeSidecarContract {
  readonly contractVersion: number;
  readonly socket: "type";
  readonly specVersion: string;
  readonly quarantine: readonly string[];
  readonly tailwindV4Enabled: boolean;
  readonly sharedRoles: readonly string[];
  readonly scopes: Readonly<Record<string, TypeScopeContract>>;
  readonly ignorePaths: readonly string[];
}

export interface MotionScopeContract {
  readonly paths: readonly string[];
  readonly exclusiveAttributes: readonly string[];
  readonly exclusiveExports: readonly string[];
}

export interface MotionSidecarContract {
  readonly contractVersion: number;
  readonly socket: "motion";
  readonly specVersion: string;
  readonly tailwindV4Enabled: boolean;
  readonly scopes: Readonly<Record<string, MotionScopeContract>>;
  readonly ignorePaths: readonly string[];
}

export interface LoadedSocketContract<T> {
  readonly contract: T;
  readonly contractPath: string;
  readonly tailwindCssPresent: boolean;
}

export interface SurfaceSidecarContract {
  readonly contractVersion: number;
  readonly socket: "surface";
  readonly specVersion: string;
  readonly radius: string;
  readonly elevation?: {
    readonly mode?: "box" | "drop" | "none";
    readonly darkMode?: "specular" | "none";
    readonly zeroDefaultShadows?: boolean;
    readonly scaleSteps?: readonly string[];
    readonly custom?: readonly string[];
  };
  readonly borders?: {
    readonly default?: "hairline" | "none";
    readonly severity?: "warning" | "error";
    readonly width?: string;
  };
  readonly glass?: {
    readonly blurSteps?: readonly string[];
    readonly edgeFadeVariants?: readonly string[];
  } | null;
  readonly layers?: Readonly<Record<string, number>> | null;
  readonly tailwindV4Enabled?: boolean;
  readonly ignorePaths?: readonly string[];
}

export interface WorkspaceContracts {
  readonly mode: "sidecar" | "guard";
  readonly color?: LoadedSocketContract<ColorSidecarContract>;
  readonly type?: LoadedSocketContract<TypeSidecarContract>;
  readonly motion?: LoadedSocketContract<MotionSidecarContract>;
  readonly surface?: LoadedSocketContract<SurfaceSidecarContract>;
  readonly surfaceCssPresent: boolean;
  readonly ignorePaths: readonly string[];
}

export class ContractVersionMismatchError extends Error {
  readonly exitCode = 2 as const;
  readonly foundVersion: number;
  readonly contractPath: string;

  constructor(contractPath: string, foundVersion: number) {
    super(
      `Unsupported contractVersion ${foundVersion} in ${contractPath} (this checker supports contractVersion ${SUPPORTED_CONTRACT_VERSION}). Run "${GUARD_UPGRADE_HINT}" to update your checker.`,
    );
    this.name = "ContractVersionMismatchError";
    this.foundVersion = foundVersion;
    this.contractPath = contractPath;
  }
}

export function normalizePosixPath(filePath: string): string {
  return filePath.replace(/\\/g, "/").replace(/^\.\//, "");
}

/**
 * Converts a glob pattern (`**`, `*`, `?`) to a RegExp, properly escaping
 * regex metacharacters like Next.js route-group parentheses `(app)` / `(marketing)`.
 */
export function globToRegExp(pattern: string): RegExp {
  const norm = normalizePosixPath(pattern);
  let regexStr = "^";
  let i = 0;

  while (i < norm.length) {
    const ch = norm[i]!;
    if (ch === "*") {
      if (norm[i + 1] === "*") {
        if (norm[i + 2] === "/") {
          regexStr += "(?:.*/)?";
          i += 3;
        } else {
          regexStr += ".*";
          i += 2;
        }
      } else {
        regexStr += "[^/]*";
        i += 1;
      }
      continue;
    }
    if (ch === "?") {
      regexStr += "[^/]";
      i += 1;
      continue;
    }
    if (".+^${}()|[]\\".includes(ch)) {
      regexStr += `\\${ch}`;
    } else {
      regexStr += ch;
    }
    i += 1;
  }

  regexStr += "$";
  return new RegExp(regexStr);
}

export function matchesAnyGlob(relPath: string, patterns: readonly string[]): boolean {
  const norm = normalizePosixPath(relPath);
  for (const pat of patterns) {
    if (globToRegExp(pat).test(norm)) {
      return true;
    }
  }
  return false;
}

export function resolveMatchedScopes(
  relPath: string,
  scopes: Readonly<Record<string, { readonly paths: readonly string[] }>>,
): string[] {
  const matched: string[] = [];
  for (const [scopeName, cfg] of Object.entries(scopes)) {
    if (cfg.paths.length > 0 && matchesAnyGlob(relPath, cfg.paths)) {
      matched.push(scopeName);
    }
  }
  return matched;
}

function readSocketSidecar<T extends { readonly contractVersion: number; readonly socket: string }>(
  rootDir: string,
  socket: "color" | "type" | "motion" | "surface",
): LoadedSocketContract<T> | undefined {
  const candidates = [
    { dir: join("src", "styles", socket), relPrefix: `src/styles/${socket}` },
    { dir: join("styles", socket), relPrefix: `styles/${socket}` },
  ];

  for (const cand of candidates) {
    const fullContractPath = join(rootDir, cand.dir, `${socket}.contract.json`);
    if (!existsSync(fullContractPath)) continue;

    const raw = readFileSync(fullContractPath, "utf8");
    const parsed = JSON.parse(raw) as T;
    if (
      typeof parsed.contractVersion !== "number" ||
      parsed.contractVersion !== SUPPORTED_CONTRACT_VERSION
    ) {
      throw new ContractVersionMismatchError(
        `${cand.relPrefix}/${socket}.contract.json`,
        typeof parsed.contractVersion === "number" ? parsed.contractVersion : -1,
      );
    }

    const tailwindCssPresent = existsSync(join(rootDir, cand.dir, `${socket}.tailwind.css`));
    return {
      contract: parsed,
      contractPath: `${cand.relPrefix}/${socket}.contract.json`,
      tailwindCssPresent,
    };
  }

  return undefined;
}

/**
 * Dual-path sidecar auto-discovery (`src/styles/{socket}/` and `styles/{socket}/`).
 * Validates `"contractVersion": 1` (throwing ContractVersionMismatchError with exitCode 2 on mismatch)
 * and gates Surface bracket checks strictly on `surface.css` presence on disk.
 */
export function loadWorkspaceContracts(rootDir: string): WorkspaceContracts {
  const color = readSocketSidecar<ColorSidecarContract>(rootDir, "color");
  const type = readSocketSidecar<TypeSidecarContract>(rootDir, "type");
  const motion = readSocketSidecar<MotionSidecarContract>(rootDir, "motion");
  const surface = readSocketSidecar<SurfaceSidecarContract>(rootDir, "surface");

  const surfaceCssPresent =
    Boolean(surface) ||
    existsSync(join(rootDir, "src", "styles", "surface.css")) ||
    existsSync(join(rootDir, "styles", "surface.css"));

  const mode: "sidecar" | "guard" = color || type || motion || surface ? "sidecar" : "guard";

  const mergedIgnore = new Set<string>(DEFAULT_CHECKER_IGNORE_PATHS);
  for (const p of color?.contract.ignorePaths ?? []) mergedIgnore.add(p);
  for (const p of type?.contract.ignorePaths ?? []) mergedIgnore.add(p);
  for (const p of motion?.contract.ignorePaths ?? []) mergedIgnore.add(p);
  for (const p of surface?.contract.ignorePaths ?? []) mergedIgnore.add(p);

  return {
    mode,
    color,
    type,
    motion,
    surface,
    surfaceCssPresent,
    ignorePaths: Array.from(mergedIgnore),
  };
}
