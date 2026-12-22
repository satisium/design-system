import { compileColor } from "../color/compile-color.js";
import type { ColorConfig, ResolvedColorIR } from "../color/types.js";
import { compileMotion } from "../motion/compile-motion.js";
import type { MotionConfig, ResolvedMotionIR } from "../motion/types.js";
import { isPlainObject } from "../shared/merge.js";
import { compileSurfaceV2 } from "../surface/compile-surface.js";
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

/** Validates a 4-socket Full System Pack (`color`, `type`, `motion`, optional `surface`). */
export function validateSystemPresetPack(
  pack: SystemPresetPackInput,
  options: PresetValidationOptions = {},
): SystemPresetPackValidationResult {
  const color = validateColorPreset(pack.color, options);
  const type = validateTypePreset(pack.type, options);
  const motion = validateMotionPreset(pack.motion, options);
  const surface = validateSurfacePreset(pack.surface ?? {});

  const errors = [...color.errors, ...type.errors, ...motion.errors, ...surface.errors];
  const warnings = [...color.warnings, ...type.warnings, ...motion.warnings, ...surface.warnings];
  const badges = dedupeStrings([
    ...color.badges,
    ...type.badges,
    ...motion.badges,
    ...surface.badges,
  ]);

  return {
    valid: color.valid && type.valid && motion.valid && surface.valid,
    errors,
    warnings,
    badges,
    sockets: { color, type, motion, surface },
  };
}
