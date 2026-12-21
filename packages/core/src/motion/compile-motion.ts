import { CONTRACT_VERSION, MOTION_SPEC_VERSION } from "../shared/constants.js";
import { isPlainObject } from "../shared/merge.js";
import {
  DesignSystemError,
  type CompileResult,
  type Diagnostic,
  type VirtualFileMap,
} from "../shared/types.js";
import { createVirtualFileMap, stableJsonStringify } from "../shared/virtual-fs.js";
import { tailwindV4MotionAdapter } from "./adapters/tailwind-v4.js";
import { parseCubicBezierCurve, solveSpring } from "./ode.js";
import type {
  MotionAdapter,
  MotionAdaptersConfig,
  MotionConfig,
  MotionContractSidecar,
  MotionCurveInput,
  MotionIntentConfig,
  MotionOverlayAdapterName,
  MotionScopeConfig,
  MotionScopeSidecar,
  PartialMotionConfig,
  ResolvedMotionChain,
  ResolvedMotionCurve,
  ResolvedMotionIR,
  SolvedSpring,
  SpringConfig,
  TailwindV4MotionAdapterOptions,
} from "./types.js";

export const TIER1_REQUIRED_SPRINGS = ["snappy", "smooth", "drawer"] as const;
export const TIER1_REQUIRED_CURVES = ["out", "inOut"] as const;
export const TIER1_REQUIRED_INTENTS = [
  "instant",
  "micro",
  "surface",
  "overlay",
  "drawer",
  "layout",
] as const;

export const DEFAULT_MOTION_IGNORE_PATHS: readonly string[] = [
  "**/emails/**",
  "**/opengraph-image.*",
  "**/*.test.*",
  "design-system/**",
  "styles/motion/motion.generated.*",
  "src/styles/motion/motion.generated.*",
];

export interface CompileMotionOptions {
  /** Optional extra pure adapters executed against ResolvedMotionIR after built-in adapters. */
  readonly extraAdapters?: ReadonlyArray<{
    readonly adapter: MotionAdapter<unknown>;
    readonly options?: unknown;
  }>;
}

const VALID_OVERLAYS = new Set<MotionOverlayAdapterName>([
  "radix",
  "base-ui",
  "react-aria",
  "popover",
]);
const KEBAB_ID_RE = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const CAMEL_OR_KEBAB_RE = /^[a-z][a-zA-Z0-9-]*$/;
const UNSAFE_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function compareLex(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function assertSafeKey(key: string, path: string): void {
  if (UNSAFE_KEYS.has(key)) {
    throw new DesignSystemError("UNSAFE_KEY", `Unsafe key "${key}" in motion config.`, path);
  }
}

function assertKebabId(value: string, kind: string, path: string): void {
  if (!KEBAB_ID_RE.test(value) || UNSAFE_KEYS.has(value)) {
    throw new DesignSystemError(
      "INVALID_IDENTIFIER",
      `Invalid ${kind} "${value}": must be kebab-case.`,
      path,
    );
  }
}

function assertMotionId(value: string, kind: string, path: string): void {
  if (!CAMEL_OR_KEBAB_RE.test(value) || UNSAFE_KEYS.has(value)) {
    throw new DesignSystemError(
      "INVALID_IDENTIFIER",
      `Invalid ${kind} "${value}": must match /^[a-z][a-zA-Z0-9-]*$/.`,
      path,
    );
  }
}

function toKebabCase(name: string): string {
  return name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
}

function toPascalCase(name: string): string {
  return name
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
}

function msToSecLiteral(ms: number): string {
  const sec = Math.round(ms) / 1000;
  return String(Number(sec.toFixed(4)));
}

function resolveTailwindOption(
  raw: boolean | TailwindV4MotionAdapterOptions | undefined,
): TailwindV4MotionAdapterOptions {
  if (typeof raw === "boolean") return { enabled: raw };
  if (raw && typeof raw === "object") return { enabled: raw.enabled === true };
  return { enabled: false };
}

interface MergedRawMotionConfig {
  preset?: string;
  target?: MotionConfig["target"];
  baseScope?: string;
  exitRatio?: number;
  reducedDurationMs?: number;
  staggerStepMs?: number;
  staggerCap?: number;
  adapters: MotionAdaptersConfig;
  springs: Record<string, SpringConfig>;
  curves: Record<string, MotionCurveInput>;
  intents: Record<string, MotionIntentConfig>;
  panel?: MotionConfig["panel"];
  scopes: Record<
    string,
    {
      paths?: readonly string[];
      springs: Record<string, SpringConfig>;
      curves: Record<string, MotionCurveInput>;
      intents: Record<string, Partial<MotionIntentConfig>>;
      exclusiveIntents: Record<string, MotionIntentConfig>;
    }
  >;
  ignorePaths?: readonly string[];
}

function mergeMotionChain(chain: ResolvedMotionChain): MergedRawMotionConfig {
  let preset: string | undefined;
  let target: MotionConfig["target"];
  let baseScope: string | undefined;
  let exitRatio: number | undefined;
  let reducedDurationMs: number | undefined;
  let staggerStepMs: number | undefined;
  let staggerCap: number | undefined;
  let adapters: MotionAdaptersConfig = {};
  let ignorePaths: readonly string[] | undefined;

  const springs: Record<string, SpringConfig> = {};
  const curves: Record<string, MotionCurveInput> = {};
  const intents: Record<string, MotionIntentConfig> = {};
  let panel: MotionConfig["panel"];
  const scopes: MergedRawMotionConfig["scopes"] = {};

  for (const rawLayer of chain) {
    if (rawLayer === undefined || rawLayer === null) continue;
    if (!isPlainObject(rawLayer)) {
      throw new DesignSystemError(
        "INVALID_CONFIG_LAYER",
        "Motion config layer must be a plain object.",
      );
    }
    const layer = rawLayer as PartialMotionConfig;

    if (layer.preset !== undefined) preset = layer.preset;
    if (layer.target !== undefined) target = layer.target;
    if (layer.baseScope !== undefined) baseScope = layer.baseScope;
    if (layer.exitRatio !== undefined) exitRatio = layer.exitRatio;
    if (layer.reducedDurationMs !== undefined) reducedDurationMs = layer.reducedDurationMs;
    if (layer.staggerStepMs !== undefined) staggerStepMs = layer.staggerStepMs;
    if (layer.staggerCap !== undefined) staggerCap = layer.staggerCap;
    if (layer.ignorePaths !== undefined) ignorePaths = [...layer.ignorePaths];
    if (layer.panel !== undefined) panel = { ...panel, ...layer.panel };
    if (layer.adapters !== undefined) {
      adapters = {
        ...adapters,
        ...layer.adapters,
        ...(layer.adapters.overlays !== undefined
          ? { overlays: [...layer.adapters.overlays] }
          : {}),
      };
    }

    if (layer.springs !== undefined) {
      for (const k of Object.keys(layer.springs).sort(compareLex)) {
        assertSafeKey(k, `springs.${k}`);
        const val = layer.springs[k];
        if (val !== undefined) springs[k] = { ...val };
      }
    }

    if (layer.curves !== undefined) {
      for (const k of Object.keys(layer.curves).sort(compareLex)) {
        assertSafeKey(k, `curves.${k}`);
        const val = layer.curves[k];
        if (val !== undefined) curves[k] = val;
      }
    }

    if (layer.intents !== undefined) {
      for (const k of Object.keys(layer.intents).sort(compareLex)) {
        assertSafeKey(k, `intents.${k}`);
        const val = layer.intents[k];
        if (val !== undefined) intents[k] = { ...intents[k], ...val };
      }
    }

    if (layer.scopes !== undefined) {
      for (const scopeName of Object.keys(layer.scopes).sort(compareLex)) {
        assertSafeKey(scopeName, `scopes.${scopeName}`);
        const scopeLayer = layer.scopes[scopeName] as MotionScopeConfig | undefined;
        if (!scopeLayer) continue;
        const existing = scopes[scopeName] ?? {
          springs: {},
          curves: {},
          intents: {},
          exclusiveIntents: {},
        };

        const mergedSprings = { ...existing.springs };
        if (scopeLayer.springs) {
          for (const k of Object.keys(scopeLayer.springs).sort(compareLex)) {
            assertSafeKey(k, `scopes.${scopeName}.springs.${k}`);
            const v = scopeLayer.springs[k];
            if (v !== undefined) mergedSprings[k] = { ...v };
          }
        }

        const mergedCurves = { ...existing.curves };
        if (scopeLayer.curves) {
          for (const k of Object.keys(scopeLayer.curves).sort(compareLex)) {
            assertSafeKey(k, `scopes.${scopeName}.curves.${k}`);
            const v = scopeLayer.curves[k];
            if (v !== undefined) mergedCurves[k] = v;
          }
        }

        const mergedIntents = { ...existing.intents };
        if (scopeLayer.intents) {
          for (const k of Object.keys(scopeLayer.intents).sort(compareLex)) {
            assertSafeKey(k, `scopes.${scopeName}.intents.${k}`);
            const v = scopeLayer.intents[k];
            if (v !== undefined) mergedIntents[k] = { ...mergedIntents[k], ...v };
          }
        }

        const mergedExclusives = { ...existing.exclusiveIntents };
        if (scopeLayer.exclusiveIntents) {
          for (const k of Object.keys(scopeLayer.exclusiveIntents).sort(compareLex)) {
            assertSafeKey(k, `scopes.${scopeName}.exclusiveIntents.${k}`);
            const v = scopeLayer.exclusiveIntents[k];
            if (v !== undefined) mergedExclusives[k] = { ...mergedExclusives[k], ...v };
          }
        }

        scopes[scopeName] = {
          paths: scopeLayer.paths !== undefined ? [...scopeLayer.paths] : existing.paths,
          springs: mergedSprings,
          curves: mergedCurves,
          intents: mergedIntents,
          exclusiveIntents: mergedExclusives,
        };
      }
    }
  }

  return {
    preset,
    target,
    baseScope,
    exitRatio,
    reducedDurationMs,
    staggerStepMs,
    staggerCap,
    adapters,
    springs,
    curves,
    intents,
    panel,
    scopes,
    ignorePaths,
  };
}

interface ResolvedPanelTimings {
  readonly flankMs: number;
  readonly collapseMs: number;
  readonly stageMs: number;
  readonly curve: string;
}

interface ResolvedScopeTimings {
  readonly instantEnterMs: number;
  readonly instantExitMs: number;
  readonly instantCurve: string;
  readonly microEnterMs: number;
  readonly microExitMs: number;
  readonly microCurve: string;
  readonly pressScale: number;
  readonly surfaceSpring: string;
  readonly surfaceExitMs: number;
  readonly surfaceScale: number;
  readonly surfaceDistancePx: number;
  readonly overlayEnterMs: number;
  readonly overlayExitMs: number;
  readonly drawerSpring: string;
  readonly drawerExitMs: number;
  readonly layoutSpring: string;
}

function renderManifest(ir: ResolvedMotionIR): string[] {
  const springUtils = ir.springOrder.map((s) => `motion-spring-${s}`).join(", ");
  const adaptersDesc = ir.overlays.length > 0 ? ir.overlays.join(", ") : "none";
  const lines: string[] = [
    "/* ============================================================================",
    " * MOTION CONTRACT MANIFEST (Motion Engine v1.7 — Do Not Edit)",
    " * Layers:    @layer motion.base, motion.safety (Pure W3C CSS — zero host coupling)",
    ` * Preset:    ${ir.presetName} (exitRatio: ${ir.exitRatio} | reduced: ${ir.reducedDurationMs}ms | tailwindV4: ${ir.tailwindV4Enabled})`,
    ` * CSS Utils: motion-instant, motion-micro, motion-press (composable), ${springUtils}`,
    " * JS Module: styles/motion/motion.generated.ts (motionSprings, motionTransitions, motionPanelTransitions, motionPresets, withReducedBlur, staggerDelay)",
    ` * Adapters:  data-motion-adapter="surface | overlay" (${adaptersDesc})`,
    ` * Scopes:    data-motion-scope="${ir.scopeOrder.join(" | ")}"`,
  ];

  const exclusiveNotes = ir.scopeOrder
    .filter(
      (s) =>
        (ir.exclusiveAttributesByScope[s] ?? []).length > 0 ||
        (ir.exclusiveExportsByScope[s] ?? []).length > 0,
    )
    .map((s) => {
      const attrs = ir.exclusiveAttributesByScope[s] ?? [];
      const exps = ir.exclusiveExportsByScope[s] ?? [];
      return `${s}: ${[...attrs, ...exps].join(", ")}`;
    });
  if (exclusiveNotes.length > 0) {
    lines.push(` * Exclusive: ${exclusiveNotes.join(" | ")}`);
  }

  lines.push(
    " * Rules:     Silence is default. Use registered .motion-* utilities or motionPresets.",
    " *            NEVER write transition-all, layout animations, raw duration-* or ease-*, or 0ms resets.",
    " * ============================================================================ */",
  );
  return lines;
}

function renderMotionCss(
  ir: ResolvedMotionIR,
  timingsByScope: Readonly<Record<string, ResolvedScopeTimings>>,
  panel: ResolvedPanelTimings,
): string {
  const baseScope = ir.baseScope;
  const baseT = timingsByScope[baseScope]!;

  const varyingSprings = new Set<string>();
  for (const sName of ir.springOrder) {
    const sigs = ir.scopeOrder.map((sc) => {
      const sp = ir.springsByScope[sc]![sName]!;
      return `${sp.settleMs}|${sp.perceptualMs}|${sp.linearCss}|${sp.fallbackBezierCss}`;
    });
    if (new Set(sigs).size > 1) varyingSprings.add(sName);
  }

  const surfaceExitVaries =
    new Set(ir.scopeOrder.map((sc) => timingsByScope[sc]!.surfaceExitMs)).size > 1;
  const overlayEnterVaries =
    new Set(ir.scopeOrder.map((sc) => timingsByScope[sc]!.overlayEnterMs)).size > 1;
  const overlayExitVaries =
    new Set(ir.scopeOrder.map((sc) => timingsByScope[sc]!.overlayExitMs)).size > 1;
  const drawerExitVaries =
    new Set(ir.scopeOrder.map((sc) => timingsByScope[sc]!.drawerExitMs)).size > 1;

  const cssHeroIntents: Array<{
    scope: string;
    name: string;
    distancePx: number;
    durationMs: number;
    curve: string;
  }> = [];
  for (const sc of ir.scopeOrder) {
    const exMap = ir.exclusiveIntentsByScope[sc] ?? {};
    for (const intentName of Object.keys(exMap).sort(compareLex)) {
      const cfg = exMap[intentName]!;
      if (cfg.mode === "css-ssr-keyframes") {
        cssHeroIntents.push({
          scope: sc,
          name: intentName,
          distancePx: cfg.distancePx ?? 14,
          durationMs: cfg.durationMs ?? 380,
          curve: cfg.curve ?? "out",
        });
      }
    }
  }

  const lines: string[] = [
    ...renderManifest(ir),
    "",
    "@layer motion.base, motion.safety;",
    "",
    "@layer motion.base {",
    "  /* 1. Invariant Base Tokens, Pre-Computed Perceptual Exits & Fallback Curves */",
    "  :root {",
    `    --motion-reduced-duration: ${ir.reducedDurationMs}ms;`,
  ];

  for (const curveName of ir.curveOrder) {
    lines.push(
      `    --motion-curve-${toKebabCase(curveName)}: ${ir.curvesByScope[baseScope]![curveName]!.css};`,
    );
  }

  lines.push(
    "",
    `    --motion-instant-enter: ${baseT.instantEnterMs}ms;`,
    `    --motion-instant-exit: ${baseT.instantExitMs}ms;`,
    `    --motion-micro-enter: ${baseT.microEnterMs}ms;`,
    `    --motion-micro-exit: ${baseT.microExitMs}ms;`,
    `    --motion-panel-flank: ${panel.flankMs}ms;`,
    `    --motion-panel-collapse: ${panel.collapseMs}ms;`,
    `    --motion-panel-stage: ${panel.stageMs}ms;`,
    `    --motion-panel-ease: var(--motion-curve-${toKebabCase(panel.curve)});`,
  );

  if (!surfaceExitVaries) {
    lines.push(`    --motion-surface-exit: ${baseT.surfaceExitMs}ms;`);
  }
  if (!overlayEnterVaries) {
    lines.push(`    --motion-overlay-enter: ${baseT.overlayEnterMs}ms;`);
  }
  if (!overlayExitVaries) {
    lines.push(`    --motion-overlay-exit: ${baseT.overlayExitMs}ms;`);
  }
  if (!drawerExitVaries) {
    lines.push(`    --motion-drawer-exit: ${baseT.drawerExitMs}ms;`);
  }

  lines.push(
    "",
    `    --motion-distance-sm: ${baseT.surfaceDistancePx}px;`,
    "    --motion-distance-md: 12px;",
    "    --motion-distance-drawer: 100%;",
    `    --motion-scale-surface: ${baseT.surfaceScale};`,
    `    --motion-press-scale: ${baseT.pressScale};`,
  );

  const invariantSprings = ir.springOrder.filter((s) => !varyingSprings.has(s));
  if (invariantSprings.length > 0) {
    lines.push("");
    for (const sName of invariantSprings) {
      const sp = ir.springsByScope[baseScope]![sName]!;
      lines.push(`    --motion-spring-${sName}-duration: ${sp.perceptualMs}ms;`);
      lines.push(`    --motion-spring-${sName}-ease: ${sp.fallbackBezierCss};`);
    }
  }
  lines.push("  }");

  // 2. Complete Scope Emission for Scope-Varying Tokens & Exclusive CSS Hero Resets
  const hasScopedTokens =
    varyingSprings.size > 0 ||
    surfaceExitVaries ||
    overlayEnterVaries ||
    overlayExitVaries ||
    drawerExitVaries ||
    cssHeroIntents.length > 0;

  if (hasScopedTokens) {
    lines.push(
      "",
      "  /* 2. Complete Scope Emission for Scope-Varying Springs & Pre-Computed Timings */",
    );
    for (const sc of ir.scopeOrder) {
      const t = timingsByScope[sc]!;
      const sel =
        sc === baseScope
          ? `:root,\n  [data-motion-scope="${baseScope}"]`
          : `[data-motion-scope="${sc}"]`;
      lines.push(`  ${sel} {`);
      if (surfaceExitVaries) lines.push(`    --motion-surface-exit: ${t.surfaceExitMs}ms;`);
      if (overlayEnterVaries) lines.push(`    --motion-overlay-enter: ${t.overlayEnterMs}ms;`);
      if (overlayExitVaries) lines.push(`    --motion-overlay-exit: ${t.overlayExitMs}ms;`);
      if (drawerExitVaries) lines.push(`    --motion-drawer-exit: ${t.drawerExitMs}ms;`);
      for (const sName of ir.springOrder) {
        if (!varyingSprings.has(sName)) continue;
        const sp = ir.springsByScope[sc]![sName]!;
        lines.push(`    --motion-spring-${sName}-duration: ${sp.perceptualMs}ms;`);
        lines.push(`    --motion-spring-${sName}-ease: ${sp.fallbackBezierCss};`);
      }
      for (const hero of cssHeroIntents) {
        const kName = toKebabCase(hero.name);
        if (hero.scope === sc) {
          lines.push(`    --motion-${kName}-distance: ${hero.distancePx}px;`);
          lines.push(`    --motion-${kName}-duration: ${hero.durationMs}ms;`);
        } else {
          lines.push(`    --motion-${kName}-distance: initial;`);
          lines.push(`    --motion-${kName}-duration: initial;`);
        }
      }
      lines.push("  }", "");
    }
    if (lines[lines.length - 1] === "") lines.pop();
  }

  // 3. Closed-Form ODE CSS linear() Springs Coupled Strictly With Settled Durations
  lines.push(
    "",
    "  /* 3. Closed-Form ODE CSS linear() Springs Coupled Strictly With Settled Durations */",
    "  @supports (transition-timing-function: linear(0, 1)) {",
  );
  if (invariantSprings.length > 0) {
    lines.push("    :root {");
    for (const sName of invariantSprings) {
      const sp = ir.springsByScope[baseScope]![sName]!;
      lines.push(`      --motion-spring-${sName}-duration: ${sp.settleMs}ms;`);
      lines.push(`      --motion-spring-${sName}-ease: ${sp.linearCss};`);
    }
    lines.push("    }");
  }
  if (varyingSprings.size > 0) {
    for (const sc of ir.scopeOrder) {
      const sel =
        sc === baseScope
          ? `:root,\n    [data-motion-scope="${baseScope}"]`
          : `[data-motion-scope="${sc}"]`;
      lines.push("", `    ${sel} {`);
      for (const sName of ir.springOrder) {
        if (!varyingSprings.has(sName)) continue;
        const sp = ir.springsByScope[sc]![sName]!;
        lines.push(`      --motion-spring-${sName}-duration: ${sp.settleMs}ms;`);
        lines.push(`      --motion-spring-${sName}-ease: ${sp.linearCss};`);
      }
      lines.push("    }");
    }
  }
  lines.push("  }");

  // 4. Self-Contained Atomic Utilities + Zero-Specificity .motion-press Fallback
  lines.push(
    "",
    "  /* 4. Self-Contained Atomic Utilities + Zero-Specificity .motion-press Fallback */",
    "  :where(.motion-press) {",
    "    transition-property: scale, opacity, background-color, border-color, color;",
    "    transition-duration: var(--motion-micro-exit);",
    "    transition-timing-function: var(--motion-curve-out);",
    "  }",
    "",
    "  .motion-instant {",
    "    transition-property: color, background-color, border-color, opacity;",
    "    transition-duration: var(--motion-instant-enter);",
    "    transition-timing-function: var(--motion-curve-out);",
    "  }",
    "",
    "  .motion-micro {",
    "    transition-property: color, background-color, border-color, opacity, transform, scale, translate;",
    "    transition-duration: var(--motion-micro-enter);",
    "    transition-timing-function: var(--motion-curve-out);",
    "  }",
    "",
    '  .motion-press:active:not(:disabled, [aria-disabled="true"], [data-disabled]) {',
    "    scale: var(--motion-press-scale);",
    "  }",
  );

  for (const sName of ir.springOrder) {
    const props =
      sName === "drawer"
        ? "transform, scale, translate, opacity"
        : "transform, scale, translate, opacity, clip-path";
    lines.push(
      "",
      `  .motion-spring-${sName} {`,
      `    transition-property: ${props};`,
      `    transition-duration: var(--motion-spring-${sName}-duration);`,
      `    transition-timing-function: var(--motion-spring-${sName}-ease);`,
      "  }",
    );
  }

  // 5. Opt-In Headless Overlay & Native Popover Adapters (Zero Bytes When Disabled)
  const overlaySet = new Set(ir.overlays);
  const surfaceSpringVar = baseT.surfaceSpring;
  if (overlaySet.size > 0) {
    lines.push("", "  /* 5. Opt-In Headless Overlay & Native Popover Adapters */");
    if (overlaySet.has("radix") || overlaySet.has("base-ui")) {
      lines.push(
        '  [data-motion-adapter="surface"][data-side="top"] { transform-origin: bottom center; --_motion-y: var(--motion-distance-sm); --_motion-x: 0px; }',
        '  [data-motion-adapter="surface"][data-side="bottom"] { transform-origin: top center; --_motion-y: calc(var(--motion-distance-sm) * -1); --_motion-x: 0px; }',
        '  [data-motion-adapter="surface"][data-side="left"] { transform-origin: right center; --_motion-x: var(--motion-distance-sm); --_motion-y: 0px; }',
        '  [data-motion-adapter="surface"][data-side="right"] { transform-origin: left center; --_motion-x: calc(var(--motion-distance-sm) * -1); --_motion-y: 0px; }',
      );
    }
    if (overlaySet.has("radix")) {
      lines.push(
        "",
        '  [data-motion-adapter="surface"][data-state="open"] {',
        `    animation: motion-surface-in var(--motion-spring-${surfaceSpringVar}-duration) var(--motion-spring-${surfaceSpringVar}-ease) both;`,
        "  }",
        "",
        '  [data-motion-adapter="surface"][data-state="closed"] {',
        "    animation: motion-surface-out var(--motion-surface-exit) var(--motion-curve-out) both;",
        "  }",
        "",
        '  [data-motion-adapter="overlay"][data-state="open"] {',
        "    animation: motion-fade-in var(--motion-overlay-enter) var(--motion-curve-out) both;",
        "  }",
        "",
        '  [data-motion-adapter="overlay"][data-state="closed"] {',
        "    animation: motion-fade-out var(--motion-overlay-exit) var(--motion-curve-out) both;",
        "  }",
      );
    }
    if (overlaySet.has("base-ui")) {
      lines.push(
        "",
        '  [data-motion-adapter="surface"][data-open] {',
        `    transition: opacity var(--motion-spring-${surfaceSpringVar}-duration) var(--motion-spring-${surfaceSpringVar}-ease), scale var(--motion-spring-${surfaceSpringVar}-duration) var(--motion-spring-${surfaceSpringVar}-ease), translate var(--motion-spring-${surfaceSpringVar}-duration) var(--motion-spring-${surfaceSpringVar}-ease);`,
        "  }",
        '  [data-motion-adapter="surface"][data-starting-style],',
        '  [data-motion-adapter="surface"][data-ending-style] {',
        "    opacity: 0;",
        "    scale: var(--motion-scale-surface);",
        "    translate: var(--_motion-x, 0px) var(--_motion-y, -6px);",
        "  }",
        '  [data-motion-adapter="surface"][data-ending-style] {',
        "    transition-duration: var(--motion-surface-exit);",
        "    transition-timing-function: var(--motion-curve-out);",
        "  }",
      );
    }
    if (overlaySet.has("react-aria")) {
      lines.push(
        "",
        '  [data-motion-adapter="surface"][data-placement="top"] { transform-origin: bottom center; --_motion-y: var(--motion-distance-sm); --_motion-x: 0px; }',
        '  [data-motion-adapter="surface"][data-placement="bottom"] { transform-origin: top center; --_motion-y: calc(var(--motion-distance-sm) * -1); --_motion-x: 0px; }',
        '  [data-motion-adapter="surface"][data-placement="left"] { transform-origin: right center; --_motion-x: var(--motion-distance-sm); --_motion-y: 0px; }',
        '  [data-motion-adapter="surface"][data-placement="right"] { transform-origin: left center; --_motion-x: calc(var(--motion-distance-sm) * -1); --_motion-y: 0px; }',
        '  [data-motion-adapter="surface"][data-entering] {',
        `    animation: motion-surface-in var(--motion-spring-${surfaceSpringVar}-duration) var(--motion-spring-${surfaceSpringVar}-ease) both;`,
        "  }",
        '  [data-motion-adapter="surface"][data-exiting] {',
        "    animation: motion-surface-out var(--motion-surface-exit) var(--motion-curve-out) both;",
        "  }",
      );
    }
    if (overlaySet.has("popover")) {
      lines.push(
        "",
        '  [popover][data-motion-adapter="surface"] {',
        "    opacity: 0;",
        "    scale: var(--motion-scale-surface);",
        "    translate: 0 calc(var(--motion-distance-sm) * -1);",
        "    transition:",
        "      opacity var(--motion-surface-exit) var(--motion-curve-out),",
        "      scale var(--motion-surface-exit) var(--motion-curve-out),",
        "      translate var(--motion-surface-exit) var(--motion-curve-out),",
        "      display var(--motion-surface-exit) allow-discrete,",
        "      overlay var(--motion-surface-exit) allow-discrete;",
        "  }",
        "",
        '  [popover][data-motion-adapter="surface"]:popover-open {',
        "    opacity: 1;",
        "    scale: 1;",
        "    translate: 0 0;",
        `    transition-duration: var(--motion-spring-${surfaceSpringVar}-duration);`,
        `    transition-timing-function: var(--motion-spring-${surfaceSpringVar}-ease);`,
        "  }",
        "",
        "  @starting-style {",
        '    [popover][data-motion-adapter="surface"]:popover-open {',
        "      opacity: 0;",
        "      scale: var(--motion-scale-surface);",
        "      translate: 0 calc(var(--motion-distance-sm) * -1);",
        "    }",
        "  }",
      );
    }
  }

  if (ir.viewTransitions) {
    lines.push(
      "",
      "  ::view-transition-old(root) {",
      "    animation: motion-fade-out var(--motion-overlay-exit) var(--motion-curve-out) both;",
      "  }",
      "  ::view-transition-new(root) {",
      "    animation: motion-fade-in var(--motion-overlay-enter) var(--motion-curve-out) both;",
      "  }",
    );
  }

  // 6. Scope-Exclusive CSS SSR Keyframe Intents (With Nested Foreign Reset)
  for (const hero of cssHeroIntents) {
    const kName = toKebabCase(hero.name);
    const curveVar = `--motion-curve-${toKebabCase(hero.curve)}`;
    lines.push(
      "",
      `  /* 6. Scope "${hero.scope}" Exclusive Intent — SSR-Safe CSS-Only Entry */`,
      `  [data-motion-scope="${hero.scope}"] [data-motion-${kName}] {`,
      `    animation: motion-${kName}-in var(--motion-${kName}-duration) var(${curveVar}) both;`,
      "  }",
      "",
      `  [data-motion-scope="${hero.scope}"] [data-motion-scope]:not([data-motion-scope="${hero.scope}"]) [data-motion-${kName}] {`,
      "    animation: none;",
      "  }",
    );
  }

  // Keyframes
  if (overlaySet.has("radix") || overlaySet.has("react-aria")) {
    lines.push(
      "",
      "  @keyframes motion-surface-in {",
      "    from { opacity: 0; scale: var(--motion-scale-surface); translate: var(--_motion-x, 0px) var(--_motion-y, -6px); }",
      "    to { opacity: 1; scale: 1; translate: 0 0; }",
      "  }",
      "",
      "  @keyframes motion-surface-out {",
      "    from { opacity: 1; scale: 1; translate: 0 0; }",
      "    to { opacity: 0; scale: var(--motion-scale-surface); translate: var(--_motion-x, 0px) var(--_motion-y, -6px); }",
      "  }",
    );
  }
  if (overlaySet.has("radix") || ir.viewTransitions) {
    lines.push(
      "",
      "  @keyframes motion-fade-in { from { opacity: 0; } to { opacity: 1; } }",
      "  @keyframes motion-fade-out { from { opacity: 1; } to { opacity: 0; } }",
    );
  }
  for (const hero of cssHeroIntents) {
    const kName = toKebabCase(hero.name);
    lines.push(
      "",
      `  @keyframes motion-${kName}-in {`,
      `    from { opacity: 0; translate: 0 var(--motion-${kName}-distance); }`,
      "    to { opacity: 1; translate: 0 0; }",
      "  }",
    );
  }
  if (cssHeroIntents.length > 0) {
    lines.push(
      "",
      "  @keyframes motion-reduced-fade {",
      "    from { opacity: 0; }",
      "    to { opacity: 1; }",
      "  }",
    );
  }

  lines.push("}", "");

  // 7. Event-Safe Vestibular Safety Layer (@layer motion.safety)
  lines.push(
    "/* 7. Event-Safe Vestibular Safety Layer (Zero !important — Exact Reduced-Motion Parity) */",
    "@layer motion.safety {",
    "  @media (prefers-reduced-motion: reduce) {",
    "    :root,",
    "    [data-motion-scope] {",
    "      --motion-distance-sm: 0px;",
    "      --motion-distance-md: 0px;",
    "      --motion-distance-drawer: 0px;",
  );
  for (const hero of cssHeroIntents) {
    lines.push(`      --motion-${toKebabCase(hero.name)}-distance: 0px;`);
  }
  lines.push(
    "      --motion-scale-surface: 1;",
    "      --motion-press-scale: 1;",
    "",
    "      --motion-instant-enter: var(--motion-reduced-duration);",
    "      --motion-instant-exit: var(--motion-reduced-duration);",
    "      --motion-micro-enter: var(--motion-reduced-duration);",
    "      --motion-micro-exit: var(--motion-reduced-duration);",
    "      --motion-panel-flank: var(--motion-reduced-duration);",
    "      --motion-panel-collapse: var(--motion-reduced-duration);",
    "      --motion-panel-stage: var(--motion-reduced-duration);",
    "      --motion-panel-ease: ease-out;",
    "      --motion-surface-exit: var(--motion-reduced-duration);",
    "      --motion-overlay-enter: var(--motion-reduced-duration);",
    "      --motion-overlay-exit: var(--motion-reduced-duration);",
    "      --motion-drawer-exit: var(--motion-reduced-duration);",
  );
  for (const hero of cssHeroIntents) {
    lines.push(
      `      --motion-${toKebabCase(hero.name)}-duration: var(--motion-reduced-duration);`,
    );
  }
  lines.push("");
  for (const sName of ir.springOrder) {
    lines.push(`      --motion-spring-${sName}-duration: var(--motion-reduced-duration);`);
  }
  lines.push("");
  for (const sName of ir.springOrder) {
    lines.push(`      --motion-spring-${sName}-ease: ease-out;`);
  }
  lines.push("    }");

  for (const hero of cssHeroIntents) {
    const kName = toKebabCase(hero.name);
    lines.push(
      "",
      `    [data-motion-scope="${hero.scope}"] [data-motion-${kName}] {`,
      "      animation: motion-reduced-fade var(--motion-reduced-duration) ease-out both;",
      "    }",
      "",
      `    [data-motion-scope="${hero.scope}"] [data-motion-scope]:not([data-motion-scope="${hero.scope}"]) [data-motion-${kName}] {`,
      "      animation: none;",
      "    }",
    );
  }

  lines.push("  }", "}");
  return lines.join("\n");
}

function renderMotionTs(
  ir: ResolvedMotionIR,
  timingsByScope: Readonly<Record<string, ResolvedScopeTimings>>,
  panel: ResolvedPanelTimings,
): string {
  const baseScope = ir.baseScope;
  const baseT = timingsByScope[baseScope]!;
  const scopeUnion = ir.scopeOrder.map((s) => `"${s}"`).join(" | ");

  const lines: string[] = [
    "/* ============================================================================",
    " * MOTION PHYSICS MODULE (Motion Engine v1.7 — Do Not Edit)",
    " * Zero Imports | Pure Data | 1:1 Per-Scope Parity With motion.generated.css",
    " * ============================================================================ */",
    "",
    `export type MotionScope = ${scopeUnion};`,
    'export type MotionSide = "top" | "bottom" | "left" | "right";',
    "export type MotionStyleMap = Record<string, string | number>;",
    "",
    "export interface MotionPresetOptions {",
    "  style?: MotionStyleMap;",
    "}",
    "",
    "const SPRINGS_BY_SCOPE = {",
  ];

  for (const sc of ir.scopeOrder) {
    lines.push(`  ${JSON.stringify(sc)}: {`);
    for (const sName of ir.springOrder) {
      const p = ir.springsByScope[sc]![sName]!.params;
      lines.push(
        `    ${JSON.stringify(sName)}: { type: "spring" as const, stiffness: ${p.stiffness}, damping: ${p.damping}, mass: ${p.mass} },`,
      );
    }
    lines.push("  },");
  }
  lines.push(
    "} as const;",
    "",
    `export const motionSprings = SPRINGS_BY_SCOPE[${JSON.stringify(baseScope)}];`,
    "",
    "export const motionCurves = {",
  );

  for (const cName of ir.curveOrder) {
    const tuple = ir.curvesByScope[baseScope]![cName]!.tuple;
    lines.push(`  ${JSON.stringify(cName)}: [${tuple.join(", ")}] as const,`);
  }
  lines.push("} as const;", "", "const TRANSITIONS_BY_SCOPE = {");

  for (const sc of ir.scopeOrder) {
    const t = timingsByScope[sc]!;
    lines.push(
      `  ${JSON.stringify(sc)}: {`,
      "    instant: {",
      `      enter: { duration: ${msToSecLiteral(t.instantEnterMs)}, ease: motionCurves[${JSON.stringify(t.instantCurve)}] },`,
      `      exit: { duration: ${msToSecLiteral(t.instantExitMs)}, ease: motionCurves[${JSON.stringify(t.instantCurve)}] },`,
      "    },",
      "    micro: {",
      `      enter: { duration: ${msToSecLiteral(t.microEnterMs)}, ease: motionCurves[${JSON.stringify(t.microCurve)}] },`,
      `      exit: { duration: ${msToSecLiteral(t.microExitMs)}, ease: motionCurves[${JSON.stringify(t.microCurve)}] },`,
      "    },",
      "    surface: {",
      `      enter: SPRINGS_BY_SCOPE[${JSON.stringify(sc)}][${JSON.stringify(t.surfaceSpring)}],`,
      `      exit: { duration: ${msToSecLiteral(t.surfaceExitMs)}, ease: motionCurves["out"] },`,
      "    },",
      "    overlay: {",
      `      enter: { duration: ${msToSecLiteral(t.overlayEnterMs)}, ease: motionCurves["out"] },`,
      `      exit: { duration: ${msToSecLiteral(t.overlayExitMs)}, ease: motionCurves["out"] },`,
      "    },",
      "    drawer: {",
      `      enter: SPRINGS_BY_SCOPE[${JSON.stringify(sc)}][${JSON.stringify(t.drawerSpring)}],`,
      `      exit: { duration: ${msToSecLiteral(t.drawerExitMs)}, ease: motionCurves["out"] },`,
      "    },",
      `    layout: SPRINGS_BY_SCOPE[${JSON.stringify(sc)}][${JSON.stringify(t.layoutSpring)}],`,
      "  },",
    );
  }

  const dist = baseT.surfaceDistancePx;
  const negDist = dist === 0 ? 0 : -dist;
  lines.push(
    "} as const;",
    "",
    `export function getMotionTransitions(scope: MotionScope = ${JSON.stringify(baseScope)}) {`,
    "  return TRANSITIONS_BY_SCOPE[scope];",
    "}",
    "",
    `export const motionTransitions = TRANSITIONS_BY_SCOPE[${JSON.stringify(baseScope)}];`,
    "",
    "export const motionPanelTransitions = {",
    `  flank: { duration: ${msToSecLiteral(panel.flankMs)}, ease: motionCurves[${JSON.stringify(panel.curve)}] },`,
    `  collapse: { duration: ${msToSecLiteral(panel.collapseMs)}, ease: motionCurves[${JSON.stringify(panel.curve)}] },`,
    `  stage: { duration: ${msToSecLiteral(panel.stageMs)}, ease: motionCurves[${JSON.stringify(panel.curve)}] },`,
    "} as const;",
    "",
    "const SURFACE_DIRECTION: Record<MotionSide, { x: number; y: number; origin: string }> = {",
    `  top: { x: 0, y: ${dist}, origin: "bottom center" },`,
    `  bottom: { x: 0, y: ${negDist}, origin: "top center" },`,
    `  left: { x: ${dist}, y: 0, origin: "right center" },`,
    `  right: { x: ${negDist}, y: 0, origin: "left center" },`,
    "};",
    "",
    "const DRAWER_OFFSET: Record<MotionSide, { x: string | number; y: string | number }> = {",
    '  top: { x: 0, y: "-100%" },',
    '  bottom: { x: 0, y: "100%" },',
    '  left: { x: "-100%", y: 0 },',
    '  right: { x: "100%", y: 0 },',
    "};",
    "",
    `export function getMotionPresets(scope: MotionScope = ${JSON.stringify(baseScope)}) {`,
    "  const transitions = TRANSITIONS_BY_SCOPE[scope];",
    "",
    "  return {",
    '    surface(side: MotionSide = "bottom", options?: MotionPresetOptions) {',
    "      const dir = SURFACE_DIRECTION[side];",
    "      return {",
    `        initial: { opacity: 0, scale: ${baseT.surfaceScale}, x: dir.x, y: dir.y },`,
    "        animate: { opacity: 1, scale: 1, x: 0, y: 0, transition: transitions.surface.enter },",
    `        exit: { opacity: 0, scale: ${baseT.surfaceScale}, x: dir.x, y: dir.y, transition: transitions.surface.exit },`,
    "        style: { transformOrigin: dir.origin, ...options?.style },",
    "      };",
    "    },",
    "",
    '    drawer(side: MotionSide = "right", options?: MotionPresetOptions) {',
    "      const offset = DRAWER_OFFSET[side];",
    "      return {",
    "        initial: { x: offset.x, y: offset.y },",
    "        animate: { x: 0, y: 0, transition: transitions.drawer.enter },",
    "        exit: { x: offset.x, y: offset.y, transition: transitions.drawer.exit },",
    "        ...(options?.style ? { style: options.style } : {}),",
    "      };",
    "    },",
    "",
    "    overlay: {",
    "      initial: { opacity: 0 },",
    "      animate: { opacity: 1, transition: transitions.overlay.enter },",
    "      exit: { opacity: 0, transition: transitions.overlay.exit },",
    "    },",
    "",
    "    layout: {",
    "      transition: transitions.layout,",
    "    },",
    "  };",
    "}",
    "",
    `export const motionPresets = getMotionPresets(${JSON.stringify(baseScope)});`,
  );

  // Scope-exclusive viewport-reveal JS presets
  for (const sc of ir.scopeOrder) {
    const exMap = ir.exclusiveIntentsByScope[sc] ?? {};
    const revealEntries = Object.keys(exMap)
      .sort(compareLex)
      .filter((k) => exMap[k]!.mode === "viewport-reveal");
    if (revealEntries.length === 0) continue;

    const exportName = `motion${toPascalCase(sc)}Presets`;
    lines.push(
      "",
      `/* Scope "${sc}" Exclusive JS Presets (Path-guarded via motion.contract.json) */`,
    );
    lines.push(`export const ${exportName} = {`);
    for (const intentName of revealEntries) {
      const cfg = exMap[intentName]!;
      const springRef = cfg.spring ?? "smooth";
      const yDist = cfg.distancePx ?? 18;
      lines.push(
        `  ${JSON.stringify(intentName)}: {`,
        `    initial: { opacity: 0, y: ${yDist} },`,
        `    whileInView: { opacity: 1, y: 0, transition: SPRINGS_BY_SCOPE[${JSON.stringify(sc)}][${JSON.stringify(springRef)}] },`,
        '    viewport: { once: true, amount: "some" as const },',
        "  },",
      );
    }
    lines.push("} as const;");
  }

  lines.push(
    "",
    "/**",
    " * Strips animated `filter: blur(...)` transitions when reduced motion is active,",
    " * preserving opacity, scale, and transform cues.",
    " */",
    "export function withReducedBlur<T extends Record<string, Record<string, unknown>>>(",
    "  variants: T,",
    "  reduced: boolean | null | undefined,",
    "): T {",
    "  if (!reduced) return variants;",
    "  const out: Record<string, Record<string, unknown>> = {};",
    "  for (const [key, state] of Object.entries(variants)) {",
    '    out[key] = "filter" in state ? { ...state, filter: "blur(0px)" } : state;',
    "  }",
    "  return out as T;",
    "}",
    "",
    `export function staggerDelay(index: number, cap = ${ir.staggerCap}): number {`,
    `  return Math.min(Math.max(index, 0), cap) * ${msToSecLiteral(ir.staggerStepMs)};`,
    "}",
  );

  if (ir.waapi) {
    lines.push("", "export const motionWaapi = {");
    for (const sName of ir.springOrder) {
      const sp = ir.springsByScope[baseScope]![sName]!;
      lines.push(
        `  ${JSON.stringify(sName)}: { duration: ${sp.settleMs}, easing: ${JSON.stringify(sp.linearCss)}, fill: "both" as const },`,
      );
    }
    lines.push("} as const;");
  }

  return lines.join("\n");
}

function buildContractSidecar(ir: ResolvedMotionIR): MotionContractSidecar {
  const scopes: Record<string, MotionScopeSidecar> = {};
  for (const sc of ir.scopeOrder) {
    scopes[sc] = {
      paths: [...(ir.scopePaths[sc] ?? [])],
      exclusiveAttributes: [...(ir.exclusiveAttributesByScope[sc] ?? [])],
      exclusiveExports: [...(ir.exclusiveExportsByScope[sc] ?? [])],
    };
  }
  return {
    contractVersion: CONTRACT_VERSION,
    socket: "motion",
    specVersion: MOTION_SPEC_VERSION,
    tailwindV4Enabled: ir.tailwindV4Enabled,
    scopes,
    ignorePaths: [...ir.ignorePaths],
  };
}

/**
 * Pure, synchronous, browser-isomorphic Motion Engine v1.7 compiler.
 * Solves springs analytically via closed-form ODEs and emits pure W3C CSS,
 * zero-import TypeScript physics, motion.contract.json, and optional adapters.
 */
export function compileMotion(
  resolvedChain: ResolvedMotionChain,
  options: CompileMotionOptions = {},
): CompileResult<ResolvedMotionIR> {
  const merged = mergeMotionChain(resolvedChain);
  const diagnostics: Diagnostic[] = [];

  const baseScope = merged.baseScope ?? "app";
  assertKebabId(baseScope, "baseScope", "baseScope");

  const exitRatio = merged.exitRatio ?? 0.72;
  if (!Number.isFinite(exitRatio) || exitRatio <= 0 || exitRatio >= 1) {
    throw new DesignSystemError(
      "INVALID_EXIT_RATIO",
      `exitRatio must be finite in (0, 1) (received ${String(exitRatio)}).`,
      "exitRatio",
    );
  }

  const reducedDurationMs = merged.reducedDurationMs ?? 120;
  if (!Number.isFinite(reducedDurationMs) || reducedDurationMs <= 0) {
    throw new DesignSystemError(
      "INVALID_REDUCED_DURATION",
      `reducedDurationMs must be a positive finite number (never 0ms; received ${String(reducedDurationMs)}).`,
      "reducedDurationMs",
    );
  }

  const staggerStepMs = merged.staggerStepMs ?? 35;
  const staggerCap = merged.staggerCap ?? 6;
  if (!Number.isFinite(staggerStepMs) || staggerStepMs < 0) {
    throw new DesignSystemError("INVALID_STAGGER", "staggerStepMs must be >= 0.", "staggerStepMs");
  }
  if (!Number.isInteger(staggerCap) || staggerCap < 1) {
    throw new DesignSystemError(
      "INVALID_STAGGER",
      "staggerCap must be an integer >= 1.",
      "staggerCap",
    );
  }

  // Validate Tier 1 core springs, curves, and 6 intents
  for (const k of Object.keys(merged.springs)) {
    assertKebabId(k, "spring name", `springs.${k}`);
  }
  for (const reqSpring of TIER1_REQUIRED_SPRINGS) {
    if (!(reqSpring in merged.springs)) {
      throw new DesignSystemError(
        "MISSING_REQUIRED_SPRING",
        `Tier 1 Motion requires core spring "${reqSpring}".`,
        `springs.${reqSpring}`,
      );
    }
  }
  const springOrder = [
    ...TIER1_REQUIRED_SPRINGS,
    ...Object.keys(merged.springs)
      .filter((k) => !(TIER1_REQUIRED_SPRINGS as readonly string[]).includes(k))
      .sort(compareLex),
  ];

  for (const k of Object.keys(merged.curves)) {
    assertMotionId(k, "curve name", `curves.${k}`);
  }
  for (const reqCurve of TIER1_REQUIRED_CURVES) {
    if (!(reqCurve in merged.curves)) {
      throw new DesignSystemError(
        "MISSING_REQUIRED_CURVE",
        `Tier 1 Motion requires core curve "${reqCurve}".`,
        `curves.${reqCurve}`,
      );
    }
  }
  const curveOrder = [
    ...TIER1_REQUIRED_CURVES,
    ...Object.keys(merged.curves)
      .filter((k) => !(TIER1_REQUIRED_CURVES as readonly string[]).includes(k))
      .sort(compareLex),
  ];

  for (const k of Object.keys(merged.intents)) {
    assertMotionId(k, "intent name", `intents.${k}`);
  }
  for (const reqIntent of TIER1_REQUIRED_INTENTS) {
    if (!(reqIntent in merged.intents)) {
      throw new DesignSystemError(
        "MISSING_REQUIRED_INTENT",
        `Tier 1 Motion requires core intent "${reqIntent}".`,
        `intents.${reqIntent}`,
      );
    }
  }

  // Validate overlay adapters
  const overlays: MotionOverlayAdapterName[] = [];
  for (const ov of merged.adapters.overlays ?? []) {
    if (!VALID_OVERLAYS.has(ov)) {
      throw new DesignSystemError(
        "UNKNOWN_OVERLAY_ADAPTER",
        `Unknown overlay adapter "${String(ov)}". Expected radix, base-ui, react-aria, or popover.`,
        "adapters.overlays",
      );
    }
    if (!overlays.includes(ov)) overlays.push(ov);
  }

  // Scope order & exclusive intents
  const scopeSet = new Set<string>([baseScope, ...Object.keys(merged.scopes)]);
  for (const s of scopeSet) {
    assertKebabId(s, "scope name", `scopes.${s}`);
  }
  const scopeOrder = [
    baseScope,
    ...Array.from(scopeSet)
      .filter((s) => s !== baseScope)
      .sort(compareLex),
  ];

  const scopePaths: Record<string, readonly string[]> = {};
  const springsByScope: Record<string, Record<string, SolvedSpring>> = {};
  const curvesByScope: Record<string, Record<string, ResolvedMotionCurve>> = {};
  const timingsByScope: Record<string, ResolvedScopeTimings> = {};
  const exclusiveIntentsByScope: Record<string, Record<string, MotionIntentConfig>> = {};
  const exclusiveAttributesByScope: Record<string, readonly string[]> = {};
  const exclusiveExportsByScope: Record<string, readonly string[]> = {};

  for (const sc of scopeOrder) {
    const scopeCfg = merged.scopes[sc];
    scopePaths[sc] = scopeCfg?.paths ? [...scopeCfg.paths] : [];

    const resolvedSprings: Record<string, SolvedSpring> = {};
    for (const sName of springOrder) {
      const springDef = scopeCfg?.springs[sName] ?? merged.springs[sName]!;
      const solved = solveSpring(springDef, `scopes.${sc}.springs.${sName}`);
      resolvedSprings[sName] = solved;
      if (solved.perceptualMs > 300) {
        diagnostics.push({
          level: "warning",
          code: "MOTION_PERCEPTUAL_CEILING_EXCEEDED",
          message: `(${sc}) spring "${sName}" perceptual duration (${solved.perceptualMs}ms) exceeds 300ms functional UI ceiling.`,
          path: `scopes.${sc}.springs.${sName}`,
        });
      }
    }
    springsByScope[sc] = resolvedSprings;

    const resolvedCurves: Record<string, ResolvedMotionCurve> = {};
    for (const cName of curveOrder) {
      const curveDef = scopeCfg?.curves[cName] ?? merged.curves[cName]!;
      resolvedCurves[cName] = parseCubicBezierCurve(curveDef, `scopes.${sc}.curves.${cName}`);
    }
    curvesByScope[sc] = resolvedCurves;

    const getIntent = (name: string): MotionIntentConfig => ({
      ...merged.intents[name],
      ...scopeCfg?.intents[name],
    });

    const instant = getIntent("instant");
    const micro = getIntent("micro");
    const surface = getIntent("surface");
    const overlay = getIntent("overlay");
    const drawer = getIntent("drawer");
    const layout = getIntent("layout");

    const instantEnterMs = Math.round(instant.durationMs ?? 90);
    const microEnterMs = Math.round(micro.durationMs ?? 135);
    const pressScale = micro.pressScale ?? 0.97;
    const surfaceScale = surface.scale ?? 0.96;
    const surfaceDistancePx = surface.distancePx ?? 6;

    if (pressScale < 0.95 || pressScale > 0.98) {
      diagnostics.push({
        level: "warning",
        code: "MOTION_SCALE_FLOOR_WARNING",
        message: `(${sc}) micro.pressScale (${pressScale}) lies outside recommended [0.95, 0.98] tactile range.`,
        path: `scopes.${sc}.intents.micro.pressScale`,
      });
    }
    if (surfaceScale < 0.95 || surfaceScale > 0.98) {
      diagnostics.push({
        level: "warning",
        code: "MOTION_SCALE_FLOOR_WARNING",
        message: `(${sc}) surface.scale (${surfaceScale}) lies outside recommended [0.95, 0.98] range.`,
        path: `scopes.${sc}.intents.surface.scale`,
      });
    }

    const surfaceSpring = surface.spring ?? "snappy";
    const overlaySpring = overlay.spring ?? "smooth";
    const drawerSpring = drawer.spring ?? "drawer";
    const layoutSpring = layout.spring ?? "snappy";

    for (const [intentName, spRef] of [
      ["surface", surfaceSpring],
      ["overlay", overlaySpring],
      ["drawer", drawerSpring],
      ["layout", layoutSpring],
    ] as const) {
      if (!(spRef in resolvedSprings)) {
        throw new DesignSystemError(
          "UNKNOWN_SPRING_REF",
          `Intent "${intentName}" references unknown spring "${spRef}".`,
          `intents.${intentName}.spring`,
        );
      }
    }

    const overlayEnterMs = overlay.durationMs ?? resolvedSprings[overlaySpring]!.perceptualMs;

    timingsByScope[sc] = {
      instantEnterMs,
      instantExitMs: Math.round(instantEnterMs * exitRatio),
      instantCurve: instant.curve ?? "out",
      microEnterMs,
      microExitMs: Math.round(microEnterMs * exitRatio),
      microCurve: micro.curve ?? "out",
      pressScale,
      surfaceSpring,
      surfaceExitMs: Math.round(resolvedSprings[surfaceSpring]!.perceptualMs * exitRatio),
      surfaceScale,
      surfaceDistancePx,
      overlayEnterMs,
      overlayExitMs: Math.round(overlayEnterMs * exitRatio),
      drawerSpring,
      drawerExitMs: Math.round(resolvedSprings[drawerSpring]!.perceptualMs * exitRatio),
      layoutSpring,
    };

    const exIntents: Record<string, MotionIntentConfig> = {};
    const exAttrs: string[] = [];
    let hasRevealExport = false;
    for (const exName of Object.keys(scopeCfg?.exclusiveIntents ?? {}).sort(compareLex)) {
      assertMotionId(exName, "exclusive intent", `scopes.${sc}.exclusiveIntents.${exName}`);
      const cfg = scopeCfg!.exclusiveIntents[exName]!;
      exIntents[exName] = cfg;
      if (cfg.mode === "css-ssr-keyframes") {
        exAttrs.push(`data-motion-${toKebabCase(exName)}`);
      } else if (cfg.mode === "viewport-reveal") {
        hasRevealExport = true;
      }
    }
    exclusiveIntentsByScope[sc] = exIntents;
    exclusiveAttributesByScope[sc] = exAttrs;
    exclusiveExportsByScope[sc] = hasRevealExport ? [`motion${toPascalCase(sc)}Presets`] : [];
  }

  const twOpts = resolveTailwindOption(merged.adapters.tailwindV4);

  const ir: ResolvedMotionIR = {
    specVersion: MOTION_SPEC_VERSION,
    presetName: merged.preset ?? "custom",
    baseScope,
    exitRatio,
    reducedDurationMs,
    staggerStepMs,
    staggerCap,
    scopeOrder,
    scopePaths,
    springOrder,
    curveOrder,
    springsByScope,
    curvesByScope,
    exclusiveIntentsByScope,
    exclusiveAttributesByScope,
    exclusiveExportsByScope,
    tailwindV4Enabled: twOpts.enabled,
    overlays,
    viewTransitions: merged.adapters.viewTransitions === true,
    waapi: merged.adapters.waapi === true,
    ignorePaths: merged.ignorePaths ?? DEFAULT_MOTION_IGNORE_PATHS,
  };

  const defaultPanelCurve = "sheet" in merged.curves ? "sheet" : "inOut";
  const panelCurve = merged.panel?.curve ?? defaultPanelCurve;
  if (!(panelCurve in merged.curves)) {
    throw new DesignSystemError(
      "UNKNOWN_CURVE_REF",
      `Panel intent references unknown curve "${panelCurve}".`,
      "panel.curve",
    );
  }
  const panel: ResolvedPanelTimings = {
    flankMs: Math.round(merged.panel?.flankMs ?? 380),
    collapseMs: Math.round(merged.panel?.collapseMs ?? 420),
    stageMs: Math.round(merged.panel?.stageMs ?? 460),
    curve: panelCurve,
  };

  const outFiles: Record<string, string> = {
    "styles/motion/motion.generated.css": renderMotionCss(ir, timingsByScope, panel),
    "styles/motion/motion.generated.ts": renderMotionTs(ir, timingsByScope, panel),
    "styles/motion/motion.contract.json": stableJsonStringify(buildContractSidecar(ir)),
  };

  if (twOpts.enabled) {
    Object.assign(outFiles, tailwindV4MotionAdapter(ir, twOpts));
  }

  for (const extra of options.extraAdapters ?? []) {
    const extraFiles: VirtualFileMap = extra.adapter(ir, extra.options);
    Object.assign(outFiles, extraFiles);
  }

  return {
    files: createVirtualFileMap(outFiles),
    diagnostics,
    meta: ir,
  };
}
