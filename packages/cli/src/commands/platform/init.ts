import { existsSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { manifest } from "@satisium/design-core";
import { atomicWriteFile } from "../../lib/atomic-write.js";
import { CliError } from "../../lib/errors.js";
import { runBuildCommand, type BuildCommandResult } from "../ds/build.js";

const DEFAULT_CSS_CANDIDATES = ["src/app/globals.css", "app/globals.css", "src/index.css"] as const;

const DESIGN_AUTHORING_SKILL = `---
name: design-authoring
description: Author or modify source design-system/*.config.ts files and recompile generated CSS, TS, and sidecar artifacts.
---

When authoring or updating design system configuration files:

1. Edit source \`design-system/*.config.ts\` files only; never hand-edit compiled \`*.generated.*\` or \`*.contract.json\` outputs.
2. Read lines 1–15 manifest header only; never load a full \`.generated.css\` file.
3. Keep \`color\`, \`type\`, \`motion\`, and \`surface\` configs pure and deterministic so downstream builds remain reproducible.
4. Recompile after edits and run \`node scripts/check-design-contract.mjs\` to confirm zero contract violations.
`;

const NEUTRAL_CONFIG_TEMPLATES: Readonly<Record<string, string>> = {
  "surface.config.ts": `export default {
  radius: "0.5rem",
  elevation: {
    mode: "box",
    darkMode: "specular",
  },
  borders: {
    default: "hairline",
    severity: "warning",
  },
  scrollbar: false,
  adapters: {
    tailwindV4: true,
  },
};
`,
  "color.config.ts": `export default {
  preset: "neutral",
  standard: "shadcn",
  baseScope: "app",
  adapters: {
    tailwindV4: {
      enabled: true,
      lockPalette: false,
      allowBlackWhiteScrims: true,
    },
  },
  modes: {
    light: { scheme: "light", default: true, invertTo: "dark" },
    sepia: { scheme: "light", extendsMode: "light", invertTo: "dim" },
    dark: { scheme: "dark", invertTo: "light" },
    dim: { scheme: "dark", extendsMode: "dark", invertTo: "sepia" },
  },
  tokens: {
    background: {
      light: "oklch(0.985 0 0)",
      sepia: "oklch(0.965 0.014 82)",
      dark: "oklch(0.135 0 0)",
      dim: "oklch(0.195 0.008 250)",
    },
    foreground: {
      light: "oklch(0.145 0 0)",
      sepia: "oklch(0.205 0.018 70)",
      dark: "oklch(0.965 0 0)",
      dim: "oklch(0.935 0.006 250)",
    },
    card: {
      light: "oklch(1.000 0 0)",
      sepia: "oklch(0.985 0.010 82)",
      dark: "oklch(0.165 0 0)",
      dim: "oklch(0.225 0.008 250)",
    },
    "card-foreground": { alias: "foreground" },
    popover: { alias: "card" },
    "popover-foreground": { alias: "foreground" },
    primary: {
      light: "oklch(0.180 0 0)",
      sepia: "oklch(0.250 0.025 65)",
      dark: "oklch(0.965 0 0)",
      dim: "oklch(0.935 0.008 250)",
    },
    "primary-foreground": {
      light: "oklch(0.985 0 0)",
      sepia: "oklch(0.980 0.010 82)",
      dark: "oklch(0.145 0 0)",
      dim: "oklch(0.175 0.008 250)",
    },
    secondary: {
      light: "oklch(0.945 0 0)",
      sepia: "oklch(0.920 0.016 80)",
      dark: "oklch(0.220 0 0)",
      dim: "oklch(0.270 0.010 250)",
    },
    "secondary-foreground": { alias: "foreground" },
    muted: { alias: "secondary" },
    "muted-foreground": {
      light: "oklch(0.450 0 0)",
      sepia: "oklch(0.440 0.020 72)",
      dark: "oklch(0.710 0 0)",
      dim: "oklch(0.720 0.010 250)",
    },
    accent: { alias: "secondary" },
    "accent-foreground": { alias: "foreground" },
    destructive: {
      light: "oklch(0.500 0.195 27.325)",
      sepia: "oklch(0.490 0.185 27.325)",
      dark: "oklch(0.520 0.195 25.331)",
      dim: "oklch(0.520 0.185 25.331)",
    },
    "destructive-foreground": {
      light: "oklch(0.985 0 0)",
      sepia: "oklch(0.985 0 0)",
      dark: "oklch(0.985 0 0)",
      dim: "oklch(0.985 0 0)",
    },
    border: {
      light: "oklch(0.895 0 0)",
      sepia: "oklch(0.860 0.018 78)",
      dark: "oklch(0.265 0 0)",
      dim: "oklch(0.310 0.012 250)",
    },
    input: { alias: "border" },
    ring: { alias: "primary" },
  },
  scopes: {
    app: {
      paths: ["src/app/(app)/**", "src/components/app/**"],
      exclusiveTokens: {
        "rail-bg": {
          light: "oklch(0.960 0 0)",
          sepia: "oklch(0.940 0.015 80)",
          dark: "oklch(0.115 0 0)",
          dim: "oklch(0.170 0.008 250)",
        },
      },
    },
    landing: {
      paths: ["src/app/(marketing)/**", "src/components/landing/**"],
      exclusiveTokens: {
        "hero-glow": {
          light: "oklch(0.940 0.010 250)",
          sepia: "oklch(0.925 0.022 75)",
          dark: "oklch(0.210 0.020 250)",
          dim: "oklch(0.255 0.022 250)",
        },
      },
    },
  },
};
`,
  "type.config.ts": `export default {
  preset: "neutral",
  baseScope: "app",
  adapters: {
    tailwindV4: true,
  },
  fonts: {
    sans: { hostVar: "--font-inter", fallback: "system-ui, -apple-system, sans-serif" },
    mono: { hostVar: "--font-geist-mono", fallback: "ui-monospace, SFMono-Regular, monospace" },
  },
  tags: {
    h1: {
      font: "sans",
      size: { min: 1.75, max: 2.25, unit: "svi" },
      leading: 1.12,
      weight: 600,
      tracking: "-0.025em",
      wrap: "balance",
    },
    h2: {
      font: "sans",
      size: { min: 1.375, max: 1.625, unit: "svi" },
      leading: 1.2,
      weight: 600,
      tracking: "-0.02em",
      wrap: "balance",
    },
    h3: { font: "sans", size: 1.125, leading: 1.25, weight: 600, tracking: "-0.015em" },
    h4: { font: "sans", size: 1.0, leading: 1.3, weight: 600 },
    h5: { font: "sans", size: 0.9375, leading: 1.35, weight: 600 },
    h6: { font: "sans", size: 0.875, leading: 1.4, weight: 600 },
    p: { font: "sans", size: 0.9375, leading: 1.6, weight: 400, wrap: "pretty" },
    small: { font: "sans", size: 0.75, leading: 1.4, weight: 400 },
    code: { font: "mono", size: 0.875, leading: 1.5, weight: 400 },
    input: { font: "sans", size: 0.875, leading: 1.4, iosZoomSafe: true },
  },
  roles: {
    "title-sm": { font: "sans", size: 1.0, leading: 1.25, weight: 600, tracking: "-0.01em" },
    "body-sm": { font: "sans", size: 0.875, leading: 1.45, weight: 400 },
    "body-xs": { font: "sans", size: 0.75, leading: 1.4, weight: 400 },
    "mono-sm": { font: "mono", size: 0.8125, leading: 1.4, weight: 400 },
    label: { font: "sans", size: 0.875, leading: 1.2, weight: 500, trim: true },
    caption: { font: "sans", size: 0.75, leading: 1.4, weight: 400 },
    eyebrow: {
      font: "sans",
      size: 0.75,
      leading: 1.2,
      weight: 500,
      trim: true,
    },
  },
  scopes: {
    app: {
      paths: ["src/app/(app)/**", "src/components/app/**"],
      exclusiveRoles: {
        kpi: { font: "sans", size: 1.75, leading: 1.1, weight: 600, numeric: "tabular-nums" },
      },
    },
    landing: {
      paths: ["src/app/(marketing)/**", "src/components/landing/**"],
      exclusiveRoles: {
        heroDisplay: {
          font: "sans",
          size: { min: 2.25, max: 3.5, unit: "svi" },
          leading: 1.05,
          weight: 600,
          tracking: "-0.03em",
          wrap: "balance",
        },
      },
    },
  },
};
`,
  "motion.config.ts": `export default {
  preset: "neutral",
  baseScope: "app",
  exitRatio: 0.72,
  reducedDurationMs: 120,
  staggerStepMs: 35,
  staggerCap: 6,
  adapters: {
    tailwindV4: true,
    overlays: ["radix", "popover"],
    viewTransitions: false,
    waapi: false,
  },
  springs: {
    snappy: { stiffness: 420, damping: 32, mass: 1 },
    smooth: { stiffness: 280, damping: 30, mass: 1 },
    drawer: { stiffness: 320, damping: 36, mass: 1 },
  },
  curves: {
    out: "cubic-bezier(0.22, 1, 0.36, 1)",
    inOut: "cubic-bezier(0.65, 0, 0.35, 1)",
  },
  intents: {
    instant: { durationMs: 90, curve: "out" },
    micro: { durationMs: 135, curve: "out", pressScale: 0.97 },
    surface: { spring: "snappy", scale: 0.96, distancePx: 6 },
    overlay: { spring: "smooth" },
    drawer: { spring: "drawer" },
    layout: { spring: "snappy" },
  },
  scopes: {
    app: {
      paths: ["src/app/(app)/**", "src/components/app/**"],
    },
    landing: {
      paths: ["src/app/(marketing)/**", "src/components/landing/**"],
      springs: {
        smooth: { stiffness: 220, damping: 28, mass: 1 },
      },
      exclusiveIntents: {
        hero: { durationMs: 380, curve: "out", distancePx: 14, mode: "css-ssr-keyframes" },
        reveal: { spring: "smooth", distancePx: 18, mode: "viewport-reveal" },
      },
    },
  },
};
`,
};

export interface InitCommandOptions {
  readonly cwd?: string;
  readonly cssPath?: string;
  readonly dryRun?: boolean;
  readonly offline?: boolean;
  readonly silent?: boolean;
}

export interface InitCommandResult {
  readonly ok: true;
  readonly exitCode: 0;
  readonly cwd: string;
  readonly cssFile: string;
  readonly cssChanged: boolean;
  readonly cssDiff: string | null;
  readonly configsCreated: readonly string[];
  readonly configsPreserved: readonly string[];
  readonly packageJsonUpdated: boolean;
  readonly scriptsAdded: readonly string[];
  readonly skillInstalled: string | null;
  readonly skillPreserved: string | null;
  readonly build: BuildCommandResult;
}

function getLayerDeclaration(): string {
  return `@layer ${manifest.cascadeLayers.join(", ")};`;
}

function resolveCssFile(cwd: string, cssPath?: string): string {
  if (cssPath) {
    const abs = resolve(cwd, cssPath);
    if (!existsSync(abs) || !statSync(abs).isFile()) {
      throw new CliError(1, "CSS_NOT_FOUND", `Specified CSS file not found: "${cssPath}".`, abs);
    }
    return abs;
  }

  for (const candidate of DEFAULT_CSS_CANDIDATES) {
    const abs = join(cwd, candidate);
    if (existsSync(abs) && statSync(abs).isFile()) {
      return abs;
    }
  }

  throw new CliError(
    1,
    "CSS_NOT_FOUND",
    `Could not detect a global CSS entry (checked ${DEFAULT_CSS_CANDIDATES.join(", ")}). Pass --css <path>.`,
    cwd,
  );
}

function buildPrependUnifiedDiff(relPath: string, original: string, addedLine: string): string {
  const firstLines = original.split(/\r?\n/).slice(0, 3);
  const oldCount = firstLines.length;
  const newCount = oldCount + 1;
  return [
    `--- a/${relPath}`,
    `+++ b/${relPath}`,
    `@@ -1,${oldCount} +1,${newCount} @@`,
    `+${addedLine}`,
    ...firstLines.map((line) => ` ${line}`),
  ].join("\n");
}

function getCliSkillTargetPath(cwd: string): string {
  const skillName = manifest.cliSkills[0] ?? "design-authoring";
  return join(cwd, ".agents", "skills", skillName, "SKILL.md");
}

/**
 * Idempotent `satisium init`:
 * 1. Detects CSS entry (or uses `--css <path>`) and prepends the 12-layer `@layer` declaration on line 1.
 * 2. Scaffolds `design-system/*.config.ts` from `neutral` defaults (`lockPalette: false`, `scrollbar: false`) without overwriting existing files.
 * 3. Adds `design:build` and `design:dev` scripts to `package.json` if missing.
 * 4. Installs the `design-authoring` skill from `cliSkills` into `.agents/skills/design-authoring/SKILL.md` if missing.
 * 5. Runs `satisium build` once.
 */
export async function runInitCommand(options: InitCommandOptions = {}): Promise<InitCommandResult> {
  const cwd = resolve(options.cwd ?? process.cwd());
  const dryRun = options.dryRun === true;
  const cssFile = resolveCssFile(cwd, options.cssPath);
  const cssRel = relative(cwd, cssFile).replace(/\\/g, "/");
  const layerDecl = getLayerDeclaration();

  // 1. Idempotently prepend 12-layer @layer declaration onto line 1
  const currentCss = readFileSync(cssFile, "utf8");
  const hasLayerDecl = currentCss.split(/\r?\n/).some((line) => line.trim() === layerDecl);

  let cssChanged = false;
  let cssDiff: string | null = null;
  if (!hasLayerDecl) {
    const nextCss = currentCss.length > 0 ? `${layerDecl}\n${currentCss}` : `${layerDecl}\n`;
    cssDiff = buildPrependUnifiedDiff(cssRel, currentCss, layerDecl);
    if (!dryRun) {
      await atomicWriteFile(cssFile, nextCss);
    }
    cssChanged = true;
  }

  // 2. Scaffold default design-system/*.config.ts without clobbering existing user files
  const configsCreated: string[] = [];
  const configsPreserved: string[] = [];
  for (const [filename, content] of Object.entries(NEUTRAL_CONFIG_TEMPLATES)) {
    const relPath = `design-system/${filename}`;
    const absPath = join(cwd, relPath);
    if (existsSync(absPath)) {
      configsPreserved.push(relPath);
      continue;
    }
    if (!dryRun) {
      await atomicWriteFile(absPath, content);
    }
    configsCreated.push(relPath);
  }

  // 3. Add design:build / design:dev scripts to package.json if absent
  const pkgPath = join(cwd, "package.json");
  let packageJsonUpdated = false;
  const scriptsAdded: string[] = [];
  if (existsSync(pkgPath) && statSync(pkgPath).isFile()) {
    const rawPkg = readFileSync(pkgPath, "utf8");
    const parsedPkg = JSON.parse(rawPkg) as { scripts?: Record<string, string> };
    const scripts: Record<string, string> = { ...(parsedPkg.scripts ?? {}) };
    if (!("design:build" in scripts)) {
      scripts["design:build"] = "satisium build";
      scriptsAdded.push("design:build");
    }
    if (!("design:dev" in scripts)) {
      scripts["design:dev"] = "satisium dev";
      scriptsAdded.push("design:dev");
    }
    if (scriptsAdded.length > 0) {
      if (!dryRun) {
        const nextPkg = { ...parsedPkg, scripts };
        await atomicWriteFile(pkgPath, `${JSON.stringify(nextPkg, null, 2)}\n`);
      }
      packageJsonUpdated = true;
    }
  }

  // 4. Install design-authoring skill (cliSkills) into .agents/skills/design-authoring/SKILL.md
  const skillPath = getCliSkillTargetPath(cwd);
  const skillRel = relative(cwd, skillPath).replace(/\\/g, "/");
  let skillInstalled: string | null = null;
  let skillPreserved: string | null = null;
  if (existsSync(skillPath)) {
    skillPreserved = skillRel;
  } else {
    if (!dryRun) {
      await atomicWriteFile(skillPath, DESIGN_AUTHORING_SKILL);
    }
    skillInstalled = skillRel;
  }

  // 5. Run build once (under dry-run, skip if no configs exist on disk yet)
  const build: BuildCommandResult =
    dryRun && configsPreserved.length === 0
      ? {
          ok: true,
          exitCode: 0,
          cwd,
          outRoot: existsSync(join(cwd, "src")) && statSync(join(cwd, "src")).isDirectory() ? join(cwd, "src") : cwd,
          sockets: [],
          files: [],
          driftedFiles: [],
          diagnostics: [],
          watchedFiles: [],
          elapsedMs: 0,
        }
      : await runBuildCommand({
          cwd,
          dryRun,
          offline: options.offline,
          silent: options.silent,
        });

  return {
    ok: true,
    exitCode: 0,
    cwd,
    cssFile: cssRel,
    cssChanged,
    cssDiff,
    configsCreated,
    configsPreserved,
    packageJsonUpdated,
    scriptsAdded,
    skillInstalled,
    skillPreserved,
    build,
  };
}
