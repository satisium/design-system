import { compileColor } from "../color/compile-color.js";
import type { ColorConfig, ResolvedColorIR } from "../color/types.js";
import { compileMotion } from "../motion/compile-motion.js";
import type { MotionConfig, ResolvedMotionIR } from "../motion/types.js";
import { isPlainObject } from "../shared/merge.js";
import { compileSurfaceV2, DEFAULT_RADIUS_STEPS } from "../surface/compile-surface.js";
import type { ResolvedSurfaceV2IR, SurfaceV2Config } from "../surface/compile-surface.js";
import { DesignSystemError, type Diagnostic } from "../shared/types.js";
import { compileType } from "../type/compile-type.js";
import type { ResolvedTypeIR, TypeConfig } from "../type/types.js";

export interface PresetValidationOptions {
  /**
   * Enables strict Marketplace Publish Gate rules:
   * - Color presets must declare `standard: "shadcn"` and pass WCAG AA core contrast pairs.
   * - Type presets must pass WCAG 1.4.4 fluid ratios with zero inlined binary/data URIs.
   * - Motion presets must satisfy sub-300ms perceptual ceiling and [0.95, 0.98] scale floor.
   */
  readonly marketplace?: boolean;
}

export interface PresetValidationResult<TMeta = unknown> {
  readonly valid: boolean;
  readonly errors: readonly Diagnostic[];
  readonly warnings: readonly Diagnostic[];
  readonly badges: readonly string[];
  readonly meta?: TMeta;
}

export interface SystemPresetPackInput {
  readonly color: unknown;
  readonly type: unknown;
  readonly motion: unknown;
  readonly surface?: unknown;
}

export interface SystemCompositionResult {
  readonly valid: boolean;
  readonly errors: readonly Diagnostic[];
  readonly warnings: readonly Diagnostic[];
}

export interface SystemPresetPackValidationResult {
  readonly valid: boolean;
  readonly errors: readonly Diagnostic[];
  readonly warnings: readonly Diagnostic[];
  readonly badges: readonly string[];
  readonly sockets: {
    readonly color: PresetValidationResult<ResolvedColorIR>;
    readonly type: PresetValidationResult<ResolvedTypeIR>;
    readonly motion: PresetValidationResult<ResolvedMotionIR>;
    readonly surface: PresetValidationResult<ResolvedSurfaceV2IR>;
  };
}

const UNSAFE_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const DATA_URI_RE = /^\s*data:/i;

function assertPureJsonData(value: unknown, path: string, errors: Diagnostic[]): void {
  if (value === null || typeof value === "boolean" || typeof value === "string") {
    return;
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      errors.push({
        level: "error",
        code: "NON_FINITE_NUMBER",
        message: `Preset value at "${path}" must be a finite JSON number.`,
        path,
      });
    }
    return;
  }
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      assertPureJsonData(value[i], `${path}[${i}]`, errors);
    }
    return;
  }
  if (isPlainObject(value)) {
    for (const key of Object.keys(value)) {
      if (UNSAFE_KEYS.has(key)) {
        errors.push({
          level: "error",
          code: "UNSAFE_KEY",
          message: `Refusing unsafe key "${key}" in preset JSON at "${path}".`,
          path: `${path}.${key}`,
        });
        continue;
      }
      assertPureJsonData(value[key], `${path}.${key}`, errors);
    }
    return;
  }

  errors.push({
    level: "error",
    code: "NON_DECLARATIVE_VALUE",
    message: `Preset value at "${path}" (${typeof value}) is not pure declarative JSON.`,
    path,
  });
}

function errorFromThrown(err: unknown, fallbackPath: string): Diagnostic {
  if (err instanceof DesignSystemError) {
    return {
      level: "error",
      code: err.code,
      message: err.message,
      path: err.path ?? fallbackPath,
    };
  }
  return {
    level: "error",
    code: "PRESET_COMPILE_ERROR",
    message: err instanceof Error ? err.message : String(err),
    path: fallbackPath,
  };
}

function dedupeStrings(values: readonly string[]): string[] {
  return Array.from(new Set(values));
}

/** Validates a declarative `color.preset.json` payload against Color Engine v1.6. */
export function validateColorPreset(
  input: unknown,
  options: PresetValidationOptions = {},
): PresetValidationResult<ResolvedColorIR> {
  const errors: Diagnostic[] = [];
  const warnings: Diagnostic[] = [];

  if (!isPlainObject(input)) {
    return {
      valid: false,
      errors: [
        {
          level: "error",
          code: "INVALID_PRESET_ROOT",
          message: "Color preset must be a plain JSON object.",
          path: "color",
        },
      ],
      warnings: [],
      badges: [],
    };
  }

  assertPureJsonData(input, "color", errors);
  if (errors.length > 0) {
    return { valid: false, errors, warnings, badges: [] };
  }

  const cfg = input as unknown as ColorConfig;
  if (options.marketplace && cfg.standard !== "shadcn") {
    errors.push({
      level: "error",
      code: "MARKETPLACE_STANDARD_REQUIRED",
      message: 'Marketplace color presets must declare standard: "shadcn".',
      path: "color.standard",
    });
  }

  try {
    const compiled = compileColor([cfg]);
    for (const diag of compiled.diagnostics) {
      if (options.marketplace && diag.code === "WCAG_CONTRAST_LOW") {
        errors.push({ ...diag, level: "error" });
      } else {
        warnings.push(diag);
      }
    }

    const badges: string[] = [
      "0 KB JS",
      `${compiled.meta?.modeOrder.length ?? 0} Modes`,
      "High-Contrast Safe",
    ];
    if (compiled.meta?.standardName === "shadcn") {
      badges.unshift("shadcn-ready");
    }
    const hasWcagLow = compiled.diagnostics.some((d) => d.code === "WCAG_CONTRAST_LOW");
    if (!hasWcagLow) {
      badges.push("WCAG AA");
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
      badges: dedupeStrings(badges),
      meta: compiled.meta,
    };
  } catch (err) {
    errors.push(errorFromThrown(err, "color"));
    return { valid: false, errors, warnings, badges: [] };
  }
}

/** Validates a declarative `type.preset.json` payload against UI Typography Engine v1.9. */
export function validateTypePreset(
  input: unknown,
  options: PresetValidationOptions = {},
): PresetValidationResult<ResolvedTypeIR> {
  const errors: Diagnostic[] = [];
  const warnings: Diagnostic[] = [];

  if (!isPlainObject(input)) {
    return {
      valid: false,
      errors: [
        {
          level: "error",
          code: "INVALID_PRESET_ROOT",
          message: "Typography preset must be a plain JSON object.",
          path: "type",
        },
      ],
      warnings: [],
      badges: [],
    };
  }

  assertPureJsonData(input, "type", errors);
  if (errors.length > 0) {
    return { valid: false, errors, warnings, badges: [] };
  }

  // Enforce zero inlined .woff2 data URIs in declarative presets
  const rawFonts = (input as Record<string, unknown>)["fonts"];
  if (isPlainObject(rawFonts)) {
    for (const [slotName, slotVal] of Object.entries(rawFonts)) {
      if (!isPlainObject(slotVal) || !Array.isArray(slotVal["files"])) continue;
      for (let i = 0; i < slotVal["files"].length; i++) {
        const file = slotVal["files"][i];
        if (
          isPlainObject(file) &&
          typeof file["src"] === "string" &&
          DATA_URI_RE.test(file["src"])
        ) {
          errors.push({
            level: "error",
            code: "INLINED_FONT_BINARY_FORBIDDEN",
            message: `Font slot "${slotName}" cannot inline binary data URIs inside a declarative preset.`,
            path: `type.fonts.${slotName}.files[${i}].src`,
          });
        }
      }
    }
  }

  if (errors.length > 0) {
    return { valid: false, errors, warnings, badges: [] };
  }

  try {
    const compiled = compileType([input as unknown as TypeConfig]);
    for (const diag of compiled.diagnostics) {
      if (
        options.marketplace &&
        (diag.code === "WCAG_FLUID_RATIO_EXCEEDED" ||
          diag.code === "WCAG_FLUID_INTERCEPT_NON_POSITIVE")
      ) {
        errors.push({ ...diag, level: "error" });
      } else {
        warnings.push(diag);
      }
    }

    const badges: string[] = ["0 KB JS", "Prose Quarantined"];
    const hasFluidWarn = compiled.diagnostics.some(
      (d) =>
        d.code === "WCAG_FLUID_RATIO_EXCEEDED" || d.code === "WCAG_FLUID_INTERCEPT_NON_POSITIVE",
    );
    if (!hasFluidWarn) {
      badges.push("WCAG 1.4.4 Fluid");
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
      badges: dedupeStrings(badges),
      meta: compiled.meta,
    };
  } catch (err) {
    errors.push(errorFromThrown(err, "type"));
    return { valid: false, errors, warnings, badges: [] };
  }
}

/** Validates a declarative `motion.preset.json` payload against Motion Engine v1.7. */
export function validateMotionPreset(
  input: unknown,
  options: PresetValidationOptions = {},
): PresetValidationResult<ResolvedMotionIR> {
  const errors: Diagnostic[] = [];
  const warnings: Diagnostic[] = [];

  if (!isPlainObject(input)) {
    return {
      valid: false,
      errors: [
        {
          level: "error",
          code: "INVALID_PRESET_ROOT",
          message: "Motion preset must be a plain JSON object.",
          path: "motion",
        },
      ],
      warnings: [],
      badges: [],
    };
  }

  assertPureJsonData(input, "motion", errors);
  if (errors.length > 0) {
    return { valid: false, errors, warnings, badges: [] };
  }

  try {
    const compiled = compileMotion([input as unknown as MotionConfig]);
    for (const diag of compiled.diagnostics) {
      if (
        options.marketplace &&
        (diag.code === "MOTION_PERCEPTUAL_CEILING_EXCEEDED" ||
          diag.code === "MOTION_SCALE_FLOOR_WARNING")
      ) {
        errors.push({ ...diag, level: "error" });
      } else {
        warnings.push(diag);
      }
    }

    const badges: string[] = ["Reduced-Motion Safe", "ODE Springs"];
    return {
      valid: errors.length === 0,
      errors,
      warnings,
      badges,
      meta: compiled.meta,
    };
  } catch (err) {
    errors.push(errorFromThrown(err, "motion"));
    return { valid: false, errors, warnings, badges: [] };
  }
}

/** Validates a declarative `surface.preset.json` payload against Surface v2.0. */
export function validateSurfacePreset(
  input: unknown = {},
): PresetValidationResult<ResolvedSurfaceV2IR> {
  const errors: Diagnostic[] = [];
  if (input !== undefined && !isPlainObject(input)) {
    return {
      valid: false,
      errors: [
        {
          level: "error",
          code: "INVALID_PRESET_ROOT",
          message: "Surface preset must be a plain JSON object.",
          path: "surface",
        },
      ],
      warnings: [],
      badges: [],
    };
  }

  if (input !== undefined) {
    assertPureJsonData(input, "surface", errors);
    if (errors.length > 0) {
      return { valid: false, errors, warnings: [], badges: [] };
    }
  }

  try {
    const compiled = compileSurfaceV2(input as SurfaceV2Config | undefined);
    return {
      valid: true,
      errors: [],
      warnings: compiled.diagnostics,
      badges: ["0 KB JS", "Light-Dark Synced"],
      meta: compiled.meta,
    };
  } catch (err) {
    errors.push(errorFromThrown(err, "surface"));
    return { valid: false, errors, warnings: [], badges: [] };
  }
}

const SURFACE_RADIUS_VAR_RE = /^var\(--surface-radius-([a-z0-9-]+)\)$/;

function extractRadiusStep(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  const varMatch = SURFACE_RADIUS_VAR_RE.exec(trimmed);
  if (varMatch?.[1]) return varMatch[1];
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * Validates cross-socket composition invariants across a 4-socket system pack:
 * 1. Every `var(--surface-radius-*)` referenced by `typeset` exists in `surface.radiusSteps`.
 * 2. Every runtime mode defined in `color.modes` is safely handled by `surface` dark/mode rules.
 * 3. If `surface` or `typeset` uses `--border`, `--background`, or `--muted-foreground`, `color` defines them.
 * 4. Declared `scopes` align across sockets (or explicitly fall back to `baseScope` without dangling references).
 */
export function validateSystemComposition(pack: SystemPresetPackInput): SystemCompositionResult {
  const errors: Diagnostic[] = [];
  const warnings: Diagnostic[] = [];

  const colorObj = isPlainObject(pack.color) ? (pack.color as Record<string, unknown>) : null;
  const typeObj = isPlainObject(pack.type) ? (pack.type as Record<string, unknown>) : null;
  const motionObj = isPlainObject(pack.motion) ? (pack.motion as Record<string, unknown>) : null;
  const surfaceObj = isPlainObject(pack.surface) ? (pack.surface as Record<string, unknown>) : {};

  // 1. typeset radius references must exist in surface.radiusSteps
  const surfaceRadiusSteps = isPlainObject(surfaceObj["radiusSteps"])
    ? new Set(Object.keys(surfaceObj["radiusSteps"]))
    : new Set(Object.keys(DEFAULT_RADIUS_STEPS));
  surfaceRadiusSteps.add("lg"); // base radius alias always present in surface ladder

  const typesetObj =
    typeObj && isPlainObject(typeObj["typeset"])
      ? (typeObj["typeset"] as Record<string, unknown>)
      : null;

  if (typesetObj) {
    const codeObj = isPlainObject(typesetObj["code"])
      ? (typesetObj["code"] as Record<string, unknown>)
      : {};
    const tableObj = isPlainObject(typesetObj["table"])
      ? (typesetObj["table"] as Record<string, unknown>)
      : {};

    const radiusRefs: Array<{ path: string; step: string }> = [
      {
        path: "type.typeset.code.inlineRadius",
        step: extractRadiusStep(codeObj["inlineRadius"]) ?? "sm",
      },
      {
        path: "type.typeset.code.blockRadius",
        step: extractRadiusStep(codeObj["blockRadius"]) ?? "xl",
      },
      {
        path: "type.typeset.table.outerRadius",
        step: extractRadiusStep(tableObj["outerRadius"]) ?? "xl",
      },
      {
        path: "type.typeset.table.innerRadius",
        step: extractRadiusStep(tableObj["innerRadius"]) ?? "lg",
      },
    ];

    for (const ref of radiusRefs) {
      if (!surfaceRadiusSteps.has(ref.step)) {
        errors.push({
          level: "error",
          code: "COMPOSITION_MISSING_RADIUS_STEP",
          message: `typeset references surface radius step "${ref.step}" (var(--surface-radius-${ref.step})) which is not defined in surface.radiusSteps.`,
          path: ref.path,
        });
      }
    }
  }

  // 2. Every runtime dark mode in color.modes must be handled by surface (no .dark-only assumption)
  const elevationObj = isPlainObject(surfaceObj["elevation"])
    ? (surfaceObj["elevation"] as Record<string, unknown>)
    : {};
  const elevationMode = elevationObj["mode"] ?? "box";
  const colorModes =
    colorObj && isPlainObject(colorObj["modes"])
      ? (colorObj["modes"] as Record<string, unknown>)
      : null;

  if (colorModes && elevationMode !== "none") {
    for (const [modeName, modeDef] of Object.entries(colorModes)) {
      if (!isPlainObject(modeDef)) continue;
      if (modeDef["scheme"] === "dark" && modeName !== "dark") {
        warnings.push({
          level: "warning",
          code: "COMPOSITION_UNHANDLED_COLOR_MODE",
          message: `Color mode "${modeName}" (scheme: "dark") is handled by light-dark() in modern browsers, but is not covered by surface's legacy @supports not (color: light-dark(...)) dark fallback selectors (.dark, [data-theme="dark"], [data-color-mode="dark"]).`,
          path: `color.modes.${modeName}`,
        });
      }
    }
  }

  // 3. Required color tokens used by surface / typeset must be defined in color.tokens
  const requiredColorTokens = new Set<string>();
  if (typesetObj) {
    requiredColorTokens.add("border");
    requiredColorTokens.add("background");
    requiredColorTokens.add("muted-foreground");
  }
  const scrollbarVal = surfaceObj["scrollbar"];
  if (scrollbarVal === true || isPlainObject(scrollbarVal)) {
    requiredColorTokens.add("border");
    requiredColorTokens.add("muted-foreground");
  }
  const glassObj = isPlainObject(surfaceObj["glass"])
    ? (surfaceObj["glass"] as Record<string, unknown>)
    : null;
  if (glassObj && isPlainObject(glassObj["edgeFade"]) && "default" in glassObj["edgeFade"]) {
    requiredColorTokens.add("background");
  }

  if (requiredColorTokens.size > 0 && colorObj) {
    const colorTokens = isPlainObject(colorObj["tokens"])
      ? (colorObj["tokens"] as Record<string, unknown>)
      : {};
    for (const token of requiredColorTokens) {
      if (!(token in colorTokens)) {
        errors.push({
          level: "error",
          code: "COMPOSITION_MISSING_COLOR_TOKEN",
          message: `surface or typeset references "--${token}", which is missing from color.tokens.`,
          path: `color.tokens.${token}`,
        });
      }
    }
  }

  // 4. Verify declared scopes align across sockets (or explicitly fall back to baseScope)
  const socketEntries: Array<{ name: string; obj: Record<string, unknown> | null }> = [
    { name: "color", obj: colorObj },
    { name: "type", obj: typeObj },
    { name: "motion", obj: motionObj },
    { name: "surface", obj: surfaceObj },
  ];

  const explicitBaseScopes = new Map<string, string>();
  const nonBaseScopesBySocket = new Map<string, Set<string>>();

  for (const { name, obj } of socketEntries) {
    if (!obj) continue;
    if (typeof obj["baseScope"] === "string" && obj["baseScope"].length > 0) {
      explicitBaseScopes.set(name, obj["baseScope"]);
    }
  }

  const baseScopeValues = new Set(explicitBaseScopes.values());
  if (baseScopeValues.size > 1) {
    const summary = Array.from(explicitBaseScopes.entries())
      .map(([socket, scope]) => `${socket}: "${scope}"`)
      .join(", ");
    errors.push({
      level: "error",
      code: "COMPOSITION_SCOPE_MISMATCH",
      message: `Sockets declare conflicting baseScope values (${summary}).`,
      path: "scopes",
    });
  }

  const sharedBaseScope = baseScopeValues.size === 1 ? Array.from(baseScopeValues)[0]! : "app";

  for (const { name, obj } of socketEntries) {
    if (!obj || !isPlainObject(obj["scopes"])) continue;
    const scopeKeys = Object.keys(obj["scopes"]).filter((k) => k !== sharedBaseScope);
    if (scopeKeys.length > 0) {
      nonBaseScopesBySocket.set(name, new Set(scopeKeys));
    }
  }

  if (nonBaseScopesBySocket.size > 1) {
    const entries = Array.from(nonBaseScopesBySocket.entries());
    const referenceSocket = entries[0]!;
    for (let i = 1; i < entries.length; i++) {
      const current = entries[i]!;
      const missingInCurrent = Array.from(referenceSocket[1]).filter((s) => !current[1].has(s));
      const missingInRef = Array.from(current[1]).filter((s) => !referenceSocket[1].has(s));
      if (missingInCurrent.length > 0 || missingInRef.length > 0) {
        const refList = Array.from(referenceSocket[1]).sort().join(", ");
        const curList = Array.from(current[1]).sort().join(", ");
        errors.push({
          level: "error",
          code: "COMPOSITION_SCOPE_MISMATCH",
          message: `Declared non-base scopes diverge between "${referenceSocket[0]}" ([${refList}]) and "${current[0]}" ([${curList}]). Align scope names or fall back cleanly to baseScope "${sharedBaseScope}".`,
          path: `${current[0]}.scopes`,
        });
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/** Validates a 4-socket Full System Pack (`color`, `type`, `motion`, optional `surface`). */
export function validateSystemPresetPack(
  pack: SystemPresetPackInput,
  options: PresetValidationOptions = {},
): SystemPresetPackValidationResult {
  const color = validateColorPreset(pack.color, options);
  const type = validateTypePreset(pack.type, options);
  const motion = validateMotionPreset(pack.motion, options);
  const surface = validateSurfacePreset(pack.surface ?? {});
  const composition =
    color.valid && type.valid && motion.valid && surface.valid
      ? validateSystemComposition(pack)
      : { valid: true, errors: [], warnings: [] };

  const errors = [
    ...color.errors,
    ...type.errors,
    ...motion.errors,
    ...surface.errors,
    ...composition.errors,
  ];
  const warnings = [
    ...color.warnings,
    ...type.warnings,
    ...motion.warnings,
    ...surface.warnings,
    ...composition.warnings,
  ];
  const badges = dedupeStrings([
    ...color.badges,
    ...type.badges,
    ...motion.badges,
    ...surface.badges,
  ]);

  return {
    valid: color.valid && type.valid && motion.valid && surface.valid && composition.valid,
    errors,
    warnings,
    badges,
    sockets: { color, type, motion, surface },
  };
}
