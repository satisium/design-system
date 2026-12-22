import { CONTRACT_VERSION, SURFACE_V2_SPEC_VERSION } from "../shared/constants.js";
import {
  DesignSystemError,
  type CompileResult,
  type ContractSidecarBase,
} from "../shared/types.js";
import { createVirtualFileMap, stableJsonStringify } from "../shared/virtual-fs.js";

export const DEFAULT_SURFACE_V2_RADIUS = "0.5rem" as const;

export const DEFAULT_RADIUS_STEPS: Readonly<Record<string, string>> = {
  sm: "-4px",
  md: "-2px",
  lg: "0px",
  xl: "+4px",
  "2xl": "+8px",
  "3xl": "+14px",
};

export interface DropShadowStepConfig {
  readonly offset: string;
  readonly lightAlpha: number;
  readonly darkAlpha?: number;
}

export const DEFAULT_DROP_SCALE: Readonly<Record<string, Required<DropShadowStepConfig>>> = {
  xs: { offset: "0 1px 1px", lightAlpha: 0.05, darkAlpha: 0.35 },
  sm: { offset: "0 1px 2px", lightAlpha: 0.15, darkAlpha: 0.45 },
  md: { offset: "0 3px 3px", lightAlpha: 0.12, darkAlpha: 0.5 },
  lg: { offset: "0 4px 4px", lightAlpha: 0.15, darkAlpha: 0.55 },
  xl: { offset: "0 9px 7px", lightAlpha: 0.1, darkAlpha: 0.6 },
  "2xl": { offset: "0 25px 25px", lightAlpha: 0.15, darkAlpha: 0.65 },
};

export type SurfaceElevationMode = "box" | "drop" | "none";
export type SurfaceDarkMode = "specular" | "none";
export type SurfaceBorderDefault = "hairline" | "none";
export type SurfaceBorderSeverity = "warning" | "error";

export interface SurfaceCustomShadowPair {
  readonly light: string;
  readonly dark?: string;
}

export interface SurfaceElevationConfig {
  readonly mode?: SurfaceElevationMode;
  readonly darkMode?: SurfaceDarkMode;
  readonly zeroDefaultShadows?: boolean;
  readonly scale?: Readonly<Record<string, DropShadowStepConfig>>;
  readonly custom?: Readonly<Record<string, string | SurfaceCustomShadowPair>>;
}

export interface SurfaceBordersConfig {
  readonly default?: SurfaceBorderDefault;
  readonly severity?: SurfaceBorderSeverity;
  readonly width?: string;
}

export interface SurfaceGlassConfig {
  readonly blur?: Readonly<Record<string, string>>;
  readonly edgeFade?: Readonly<Record<string, string>>;
}

export interface SurfaceScrollbarConfig {
  readonly width?: string;
  readonly radius?: string;
  readonly track?: string;
}

export interface SurfaceRoleConfig {
  readonly radius?: string;
  readonly elevation?: string;
  readonly blur?: string;
}

export interface SurfaceAdaptersConfig {
  readonly tailwindV4?: boolean;
}

export interface SurfaceScopeConfig {
  readonly paths?: readonly string[];
}

export interface SurfaceV2Config {
  readonly radius?: string;
  readonly radiusSteps?: Readonly<Record<string, string>>;
  readonly cornerShape?: string | null;
  readonly elevation?: SurfaceElevationConfig;
  readonly borders?: SurfaceBordersConfig;
  readonly glass?: SurfaceGlassConfig;
  readonly layers?: Readonly<Record<string, number>>;
  readonly scrollbar?: boolean | SurfaceScrollbarConfig;
  readonly roles?: Readonly<Record<string, SurfaceRoleConfig>>;
  readonly adapters?: SurfaceAdaptersConfig;
  readonly scopes?: Readonly<Record<string, SurfaceScopeConfig>>;
  readonly ignorePaths?: readonly string[];
}

export interface SurfaceContractSidecar extends ContractSidecarBase {
  readonly socket: "surface";
  readonly specVersion: typeof SURFACE_V2_SPEC_VERSION;
  readonly radius: string;
  readonly radiusSteps: readonly string[];
  readonly cornerShape: string | null;
  readonly elevation: {
    readonly mode: SurfaceElevationMode;
    readonly darkMode: SurfaceDarkMode;
    readonly zeroDefaultShadows: boolean;
    readonly scaleSteps: readonly string[];
    readonly custom: readonly string[];
  };
  readonly borders: {
    readonly default: SurfaceBorderDefault;
    readonly severity: SurfaceBorderSeverity;
    readonly width: string;
  };
  readonly glass: {
    readonly blurSteps: readonly string[];
    readonly edgeFadeVariants: readonly string[];
  } | null;
  readonly layers: Readonly<Record<string, number>> | null;
  readonly scrollbarEnabled: boolean;
  readonly roles: readonly string[];
  readonly tailwindV4Enabled: boolean;
  readonly scopes: Readonly<Record<string, { readonly paths: readonly string[] }>>;
  readonly ignorePaths: readonly string[];
}

export interface ResolvedSurfaceV2IR {
  readonly specVersion: typeof SURFACE_V2_SPEC_VERSION;
  readonly contractVersion: typeof CONTRACT_VERSION;
  readonly radius: string;
  readonly elevationMode: SurfaceElevationMode;
  readonly borderDefault: SurfaceBorderDefault;
}

export const DEFAULT_SURFACE_V2_IGNORE_PATHS: readonly string[] = [
  "**/emails/**",
  "**/opengraph-image.*",
  "**/*.test.*",
  "**/*.spec.*",
  "design-system/**",
  "styles/surface/**",
  "src/styles/surface/**",
  "styles/surface.css",
  "src/styles/surface.css",
];

const UNSAFE_CSS_VALUE_RE = /[;{}\r\n]|\/\*|\*\/|@import|url\s*\(/i;
const CORNER_SHAPE_KEYWORDS = new Set(["round", "squircle", "scoop", "bevel", "notch"]);
const CORNER_SHAPE_SUPERELLIPSE_RE = /^superellipse\(-?\d+(?:\.\d+)?\)$/;
const OFFSET_RE = /^([+-])?(\d+(?:\.\d+)?)(px|rem|em)$/;
const KEY_RE = /^[a-z0-9-]+$/;

interface NormalizedElevation {
  readonly mode: SurfaceElevationMode;
  readonly darkMode: SurfaceDarkMode;
  readonly zeroDefaultShadows: boolean;
  readonly scale: Readonly<Record<string, Required<DropShadowStepConfig>>> | null;
  readonly custom: Readonly<
    Record<string, { readonly light: string; readonly dark: string }>
  > | null;
}

interface NormalizedSurfaceConfig {
  readonly radius: string;
  readonly radiusSteps: Readonly<Record<string, string>>;
  readonly cornerShape: string | null;
  readonly elevation: NormalizedElevation;
  readonly borders: {
    readonly default: SurfaceBorderDefault;
    readonly severity: SurfaceBorderSeverity;
    readonly width: string;
  };
  readonly glass: {
    readonly blur: Readonly<Record<string, string>> | null;
    readonly edgeFade: Readonly<Record<string, string>> | null;
  } | null;
  readonly layers: Readonly<Record<string, number>> | null;
  readonly scrollbar: {
    readonly width: string;
    readonly radius: string;
    readonly track: string;
  } | null;
  readonly roles: Readonly<Record<string, SurfaceRoleConfig>> | null;
  readonly adapters: { readonly tailwindV4: boolean };
  readonly scopes: Readonly<Record<string, { readonly paths: readonly string[] }>>;
  readonly ignorePaths: readonly string[];
}

function assertSafeKey(key: string, label: string): string {
  if (!KEY_RE.test(key)) {
    throw new DesignSystemError(
      `INVALID_SURFACE_${label}`,
      `Invalid token key "${key}".`,
      label.toLowerCase(),
    );
  }
  return key;
}

function assertSafeCss(value: unknown, label: string): string {
  if (typeof value !== "string") {
    throw new DesignSystemError(
      `INVALID_SURFACE_${label}`,
      "Expected a non-empty CSS string.",
      label.toLowerCase(),
    );
  }
  const trimmed = value.trim();
  if (!trimmed || UNSAFE_CSS_VALUE_RE.test(trimmed)) {
    throw new DesignSystemError(
      `INVALID_SURFACE_${label}`,
      `Unsafe CSS value "${value}".`,
      label.toLowerCase(),
    );
  }
  return trimmed;
}

function formatRadiusCalc(rawOffset: string, stepName: string): string {
  const safe = assertSafeCss(rawOffset, `RADIUS_STEP_${stepName.toUpperCase()}`);
  const match = safe.match(OFFSET_RE);
  if (!match) {
    throw new DesignSystemError(
      "INVALID_SURFACE_RADIUS_STEP",
      `Step "${stepName}" offset "${rawOffset}" must look like "-4px", "0px", or "+8px".`,
      `radiusSteps.${stepName}`,
    );
  }
  const sign = match[1] === "-" ? "-" : "+";
  const amount = Number(match[2]);
  const unit = match[3]!;
  if (amount === 0) return "var(--radius)";
  return `calc(var(--radius) ${sign} ${amount}${unit})`;
}

function normalizeDropScale(
  rawScale?: Readonly<Record<string, DropShadowStepConfig>>,
): Readonly<Record<string, Required<DropShadowStepConfig>>> {
  const src = rawScale ?? DEFAULT_DROP_SCALE;
  const out: Record<string, Required<DropShadowStepConfig>> = {};
  for (const [step, cfg] of Object.entries(src)) {
    assertSafeKey(step, "ELEVATION_SCALE");
    if (!cfg || typeof cfg !== "object") {
      throw new DesignSystemError(
        "INVALID_SURFACE_ELEVATION_SCALE",
        `Step "${step}" must be an object.`,
        `elevation.scale.${step}`,
      );
    }
    const offset = assertSafeCss(cfg.offset, `ELEVATION_${step.toUpperCase()}`);
    const lightAlpha = Number(cfg.lightAlpha);
    const darkAlpha = Number(cfg.darkAlpha ?? cfg.lightAlpha);
    if (
      !Number.isFinite(lightAlpha) ||
      lightAlpha < 0 ||
      lightAlpha > 1 ||
      !Number.isFinite(darkAlpha) ||
      darkAlpha < 0 ||
      darkAlpha > 1
    ) {
      throw new DesignSystemError(
        "INVALID_SURFACE_ELEVATION_SCALE",
        `Alphas for "${step}" must be numbers between 0 and 1.`,
        `elevation.scale.${step}`,
      );
    }
    out[step] = { offset, lightAlpha, darkAlpha };
  }
  return out;
}

function normalizeCustomShadows(
  rawCustom?: Readonly<Record<string, string | SurfaceCustomShadowPair>>,
): Readonly<Record<string, { readonly light: string; readonly dark: string }>> | null {
  if (!rawCustom || typeof rawCustom !== "object") return null;
  const out: Record<string, { light: string; dark: string }> = {};
  for (const [name, def] of Object.entries(rawCustom)) {
    assertSafeKey(name, "ELEVATION_CUSTOM");
    if (typeof def === "string") {
      const val = assertSafeCss(def, `CUSTOM_${name.toUpperCase()}`);
      out[name] = { light: val, dark: val };
    } else if (def && typeof def === "object") {
      out[name] = {
        light: assertSafeCss(def.light, `CUSTOM_${name.toUpperCase()}_LIGHT`),
        dark: assertSafeCss(def.dark ?? def.light, `CUSTOM_${name.toUpperCase()}_DARK`),
      };
    } else {
      throw new DesignSystemError(
        "INVALID_SURFACE_CUSTOM",
        `"${name}" must be a CSS string or { light, dark }.`,
        `elevation.custom.${name}`,
      );
    }
  }
  return Object.keys(out).length ? out : null;
}

function normalizeGlass(rawGlass?: SurfaceGlassConfig): {
  readonly blur: Readonly<Record<string, string>> | null;
  readonly edgeFade: Readonly<Record<string, string>> | null;
} | null {
  if (!rawGlass || typeof rawGlass !== "object") return null;
  let blur: Record<string, string> | null = null;
  if (rawGlass.blur && typeof rawGlass.blur === "object") {
    blur = {};
    for (const [name, val] of Object.entries(rawGlass.blur)) {
      assertSafeKey(name, "GLASS_BLUR");
      blur[name] = assertSafeCss(val, `GLASS_BLUR_${name.toUpperCase()}`);
    }
    if (!Object.keys(blur).length) blur = null;
  }

  let edgeFade: Record<string, string> | null = null;
  if (rawGlass.edgeFade && typeof rawGlass.edgeFade === "object") {
    edgeFade = {};
    for (const [name, val] of Object.entries(rawGlass.edgeFade)) {
      assertSafeKey(name, "GLASS_EDGE_FADE");
      edgeFade[name] = assertSafeCss(val, `GLASS_EDGE_FADE_${name.toUpperCase()}`);
    }
    if (!Object.keys(edgeFade).length) edgeFade = null;
  }

  return blur || edgeFade ? { blur, edgeFade } : null;
}

function normalizeLayers(
  rawLayers?: Readonly<Record<string, number>>,
): Readonly<Record<string, number>> | null {
  if (!rawLayers || typeof rawLayers !== "object") return null;
  const out: Record<string, number> = {};
  for (const [name, value] of Object.entries(rawLayers)) {
    assertSafeKey(name, "LAYER");
    if (typeof value !== "number" || !Number.isInteger(value)) {
      throw new DesignSystemError(
        "INVALID_SURFACE_LAYER",
        `"${name}" must be an integer.`,
        `layers.${name}`,
      );
    }
    out[name] = value;
  }
  return Object.keys(out).length ? out : null;
}

function normalizeCornerShape(value: unknown): string | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value !== "string") {
    throw new DesignSystemError(
      "INVALID_SURFACE_CORNER_SHAPE",
      `Invalid cornerShape "${String(value)}". Expected null, "round", "squircle", "scoop", "bevel", "notch", or superellipse(<number>).`,
      "cornerShape",
    );
  }
  const trimmed = value.trim();
  if (CORNER_SHAPE_KEYWORDS.has(trimmed) || CORNER_SHAPE_SUPERELLIPSE_RE.test(trimmed)) {
    return trimmed;
  }
  throw new DesignSystemError(
    "INVALID_SURFACE_CORNER_SHAPE",
    `Invalid cornerShape "${value}". Expected null, "round", "squircle", "scoop", "bevel", "notch", or superellipse(<number>).`,
    "cornerShape",
  );
}

function normalizeScrollbar(
  rawScrollbar: boolean | SurfaceScrollbarConfig | undefined,
  radiusSteps: Readonly<Record<string, string>>,
): NormalizedSurfaceConfig["scrollbar"] {
  if (!rawScrollbar) return null;
  if (rawScrollbar === true) {
    if (!("sm" in radiusSteps)) {
      throw new DesignSystemError(
        "INVALID_SURFACE_SCROLLBAR",
        'Unknown radius step "sm".',
        "scrollbar.radius",
      );
    }
    return { width: "6px", radius: "sm", track: "transparent" };
  }
  if (typeof rawScrollbar !== "object") {
    throw new DesignSystemError(
      "INVALID_SURFACE_SCROLLBAR",
      "Expected a boolean or scrollbar configuration object.",
      "scrollbar",
    );
  }
  const width = assertSafeCss(rawScrollbar.width ?? "6px", "SCROLLBAR_WIDTH");
  const radiusKey = rawScrollbar.radius ?? "sm";
  if (!(radiusKey in radiusSteps)) {
    throw new DesignSystemError(
      "INVALID_SURFACE_SCROLLBAR",
      `Unknown radius step "${radiusKey}".`,
      "scrollbar.radius",
    );
  }
  const track = assertSafeCss(rawScrollbar.track ?? "transparent", "SCROLLBAR_TRACK");
  return { width, radius: radiusKey, track };
}

function normalizeRoles(
  rawRoles: Readonly<Record<string, SurfaceRoleConfig>> | undefined,
  ctx: {
    readonly radiusSteps: Readonly<Record<string, string>>;
    readonly elevation: NormalizedElevation;
    readonly glass: NormalizedSurfaceConfig["glass"];
  },
): Readonly<Record<string, SurfaceRoleConfig>> | null {
  if (!rawRoles || typeof rawRoles !== "object") return null;
  const out: Record<string, SurfaceRoleConfig> = {};
  for (const [name, def] of Object.entries(rawRoles)) {
    assertSafeKey(name, "ROLE");
    if (!def || typeof def !== "object") {
      throw new DesignSystemError(
        "INVALID_SURFACE_ROLE",
        `"${name}" must be an object.`,
        `roles.${name}`,
      );
    }
    const role: { radius?: string; elevation?: string; blur?: string } = {};
    if (def.radius !== undefined) {
      if (!(def.radius in ctx.radiusSteps)) {
        throw new DesignSystemError(
          "INVALID_SURFACE_ROLE",
          `"${name}" references unknown radius "${def.radius}".`,
          `roles.${name}.radius`,
        );
      }
      role.radius = def.radius;
    }
    if (def.elevation !== undefined) {
      const validDrop =
        ctx.elevation.mode === "drop" &&
        ctx.elevation.scale !== null &&
        def.elevation in ctx.elevation.scale;
      const validBox =
        ctx.elevation.mode === "box" && ["xs", "sm", "md", "lg"].includes(def.elevation);
      const validCustom = Boolean(ctx.elevation.custom && def.elevation in ctx.elevation.custom);
      if (!validDrop && !validBox && !validCustom) {
        throw new DesignSystemError(
          "INVALID_SURFACE_ROLE",
          `"${name}" references unknown elevation "${def.elevation}".`,
          `roles.${name}.elevation`,
        );
      }
      role.elevation = def.elevation;
    }
    if (def.blur !== undefined) {
      if (!ctx.glass?.blur || !(def.blur in ctx.glass.blur)) {
        throw new DesignSystemError(
          "INVALID_SURFACE_ROLE",
          `"${name}" references unknown glass blur "${def.blur}".`,
          `roles.${name}.blur`,
        );
      }
      role.blur = def.blur;
    }
    out[name] = role;
  }
  return Object.keys(out).length ? out : null;
}

function normalizeConfig(raw: SurfaceV2Config = {}): NormalizedSurfaceConfig {
  if (!raw || typeof raw !== "object") {
    throw new DesignSystemError("INVALID_SURFACE_CONFIG", "Expected an object.");
  }

  const radius = assertSafeCss(raw.radius ?? DEFAULT_SURFACE_V2_RADIUS, "RADIUS");

  const rawSteps = raw.radiusSteps ?? DEFAULT_RADIUS_STEPS;
  const radiusSteps: Record<string, string> = {};
  for (const [name, offset] of Object.entries(rawSteps)) {
    assertSafeKey(name, "RADIUS_STEP");
    radiusSteps[name] = formatRadiusCalc(offset, name);
  }

  const cornerShape = normalizeCornerShape(raw.cornerShape);

  const rawElev = raw.elevation ?? {};
  const mode: SurfaceElevationMode = rawElev.mode ?? "box";
  if (mode !== "box" && mode !== "drop" && mode !== "none") {
    throw new DesignSystemError(
      "INVALID_SURFACE_ELEVATION_MODE",
      `Invalid mode "${String(mode)}" (expected "box" | "drop" | "none").`,
      "elevation.mode",
    );
  }
  const darkMode: SurfaceDarkMode = rawElev.darkMode ?? (mode === "box" ? "specular" : "none");
  if (darkMode !== "specular" && darkMode !== "none") {
    throw new DesignSystemError(
      "INVALID_SURFACE_DARK_MODE",
      `Invalid darkMode "${String(darkMode)}" (expected "specular" | "none").`,
      "elevation.darkMode",
    );
  }
  if (mode === "drop" && darkMode === "specular") {
    throw new DesignSystemError(
      "INVALID_SURFACE_DARK_MODE",
      "darkMode: 'specular' is only supported with elevation.mode: 'box'; use darkMode: 'none' with mode: 'drop'.",
      "elevation.darkMode",
    );
  }
  const zeroDefaultShadows =
    typeof rawElev.zeroDefaultShadows === "boolean" ? rawElev.zeroDefaultShadows : mode !== "box";
  const scale = mode === "drop" ? normalizeDropScale(rawElev.scale) : null;
  const custom = normalizeCustomShadows(rawElev.custom);

  const elevation: NormalizedElevation = { mode, darkMode, zeroDefaultShadows, scale, custom };

  const rawBorders = raw.borders ?? {};
  const borderDefault: SurfaceBorderDefault = rawBorders.default ?? "hairline";
  if (borderDefault !== "hairline" && borderDefault !== "none") {
    throw new DesignSystemError(
      "INVALID_SURFACE_BORDER_DEFAULT",
      `Invalid borders.default "${String(borderDefault)}" (expected "hairline" | "none").`,
      "borders.default",
    );
  }
  const borderSeverity: SurfaceBorderSeverity = rawBorders.severity ?? "warning";
  if (borderSeverity !== "warning" && borderSeverity !== "error") {
    throw new DesignSystemError(
      "INVALID_SURFACE_BORDER_SEVERITY",
      `Invalid borders.severity "${String(borderSeverity)}" (expected "warning" | "error").`,
      "borders.severity",
    );
  }
  const borderWidth = assertSafeCss(rawBorders.width ?? "1px", "BORDER_WIDTH");

  const glass = normalizeGlass(raw.glass);
  const layers = normalizeLayers(raw.layers);
  const scrollbar = normalizeScrollbar(raw.scrollbar, radiusSteps);
  const roles = normalizeRoles(raw.roles, { radiusSteps, elevation, glass });

  const tailwindV4 = raw.adapters?.tailwindV4 !== false;

  const scopes: Record<string, { paths: readonly string[] }> = {};
  if (raw.scopes && typeof raw.scopes === "object") {
    for (const [scopeName, scopeCfg] of Object.entries(raw.scopes)) {
      scopes[scopeName] = {
        paths: Array.isArray(scopeCfg?.paths) ? [...scopeCfg.paths] : [],
      };
    }
  }

  const ignorePaths = Array.from(
    new Set([
      ...DEFAULT_SURFACE_V2_IGNORE_PATHS,
      ...(Array.isArray(raw.ignorePaths) ? raw.ignorePaths : []),
    ]),
  );

  return {
    radius,
    radiusSteps,
    cornerShape,
    elevation,
    borders: { default: borderDefault, severity: borderSeverity, width: borderWidth },
    glass,
    layers,
    scrollbar,
    roles,
    adapters: { tailwindV4 },
    scopes,
    ignorePaths,
  };
}

function renderBoxElevationCss(darkMode: SurfaceDarkMode): string {
  const darkLine =
    darkMode === "specular"
      ? {
          xs: `0 1px 2px light-dark(oklch(0 0 0 / 0.05), oklch(0 0 0 / 0.35)), inset 0 1px 0 light-dark(transparent, oklch(1 0 0 / 0.06))`,
          sm: `0 2px 5px light-dark(oklch(0 0 0 / 0.07), oklch(0 0 0 / 0.45)), 0 1px 2px light-dark(oklch(0 0 0 / 0.04), transparent), inset 0 1px 0 light-dark(transparent, oklch(1 0 0 / 0.07))`,
          md: `0 6px 16px light-dark(oklch(0 0 0 / 0.08), oklch(0 0 0 / 0.55)), 0 2px 4px light-dark(oklch(0 0 0 / 0.04), transparent), inset 0 1px 0 light-dark(transparent, oklch(1 0 0 / 0.08))`,
          lg: `0 14px 32px light-dark(oklch(0 0 0 / 0.10), oklch(0 0 0 / 0.65)), 0 4px 10px light-dark(oklch(0 0 0 / 0.05), transparent), inset 0 1px 0 light-dark(transparent, oklch(1 0 0 / 0.10))`,
        }
      : {
          xs: `0 1px 2px light-dark(oklch(0 0 0 / 0.05), transparent)`,
          sm: `0 2px 5px light-dark(oklch(0 0 0 / 0.07), transparent), 0 1px 2px light-dark(oklch(0 0 0 / 0.04), transparent)`,
          md: `0 6px 16px light-dark(oklch(0 0 0 / 0.08), transparent), 0 2px 4px light-dark(oklch(0 0 0 / 0.04), transparent)`,
          lg: `0 14px 32px light-dark(oklch(0 0 0 / 0.10), transparent), 0 4px 10px light-dark(oklch(0 0 0 / 0.05), transparent)`,
        };

  const legacyDark =
    darkMode === "specular"
      ? `      --surface-shadow-xs: 0 1px 2px oklch(0 0 0 / 0.35), inset 0 1px 0 oklch(1 0 0 / 0.06);
      --surface-shadow-sm: 0 2px 6px oklch(0 0 0 / 0.45), inset 0 1px 0 oklch(1 0 0 / 0.07);
      --surface-shadow-md: 0 8px 20px oklch(0 0 0 / 0.55), inset 0 1px 0 oklch(1 0 0 / 0.08);
      --surface-shadow-lg: 0 16px 36px oklch(0 0 0 / 0.65), inset 0 1px 0 oklch(1 0 0 / 0.10);`
      : `      --surface-shadow-xs: none;
      --surface-shadow-sm: none;
      --surface-shadow-md: none;
      --surface-shadow-lg: none;`;

  return `
  /* Mode-Aware Box Elevation (tracks color-scheme across 1..N modes) */
  @supports (color: light-dark(black, white)) {
    :root {
      --surface-shadow-xs: ${darkLine.xs};
      --surface-shadow-sm: ${darkLine.sm};
      --surface-shadow-md: ${darkLine.md};
      --surface-shadow-lg: ${darkLine.lg};
    }
  }

  @supports not (color: light-dark(black, white)) {
    :root {
      --surface-shadow-xs: 0 1px 2px oklch(0 0 0 / 0.05);
      --surface-shadow-sm: 0 1px 3px oklch(0 0 0 / 0.08), 0 1px 2px oklch(0 0 0 / 0.04);
      --surface-shadow-md: 0 4px 12px oklch(0 0 0 / 0.08), 0 2px 4px oklch(0 0 0 / 0.04);
      --surface-shadow-lg: 0 12px 28px oklch(0 0 0 / 0.10), 0 4px 10px oklch(0 0 0 / 0.05);
    }

    .dark,
    [data-theme="dark"],
    [data-color-mode="dark"] {
${legacyDark}
    }
  }
`;
}

function renderDropElevationCss(
  scale: Readonly<Record<string, Required<DropShadowStepConfig>>>,
  darkMode: SurfaceDarkMode,
): string {
  const entries = Object.entries(scale);
  const modernLines = entries.map(([step, cfg]) => {
    const darkColor = darkMode === "specular" ? `oklch(0 0 0 / ${cfg.darkAlpha})` : "transparent";
    return `      --surface-drop-${step}: drop-shadow(${cfg.offset} light-dark(oklch(0 0 0 / ${cfg.lightAlpha}), ${darkColor}));`;
  });
  const legacyLightLines = entries.map(
    ([step, cfg]) =>
      `      --surface-drop-${step}: drop-shadow(${cfg.offset} oklch(0 0 0 / ${cfg.lightAlpha}));`,
  );
  const legacyDarkLines = entries.map(([step, cfg]) =>
    darkMode === "specular"
      ? `      --surface-drop-${step}: drop-shadow(${cfg.offset} oklch(0 0 0 / ${cfg.darkAlpha}));`
      : `      --surface-drop-${step}: none;`,
  );
  const baseUtils = entries.map(
    ([step]) => `  .surface-drop-${step} {\n    filter: var(--surface-drop-${step});\n  }`,
  );

  return `
  /* Mode-Aware Drop-Shadow Elevation (tracks color-scheme across 1..N modes) */
  @supports (color: light-dark(black, white)) {
    :root {
${modernLines.join("\n")}
    }
  }

  @supports not (color: light-dark(black, white)) {
    :root {
${legacyLightLines.join("\n")}
    }

    .dark,
    [data-theme="dark"],
    [data-color-mode="dark"] {
${legacyDarkLines.join("\n")}
    }
  }

  /* Self-Contained Drop Utilities (overridden when host utility adapter is loaded) */
${baseUtils.join("\n")}
`;
}

function renderCustomShadowsCss(custom: NormalizedElevation["custom"]): string {
  if (!custom) return "";
  const entries = Object.entries(custom);
  const lightLines = entries.map(([name, def]) => `    --surface-shadow-${name}: ${def.light};`);
  const darkLines = entries.map(([name, def]) => `    --surface-shadow-${name}: ${def.dark};`);
  return `
  /* Custom Named Optical Shadows */
  :root {
${lightLines.join("\n")}
  }

  .dark,
  [data-theme="dark"],
  [data-color-mode="dark"] {
${darkLines.join("\n")}
  }
`;
}

function renderGlassCss(glass: NormalizedSurfaceConfig["glass"]): string {
  if (!glass) return "";
  let out = "";

  if (glass.blur) {
    const vars = Object.entries(glass.blur).map(
      ([name, val]) => `    --surface-blur-${name}: ${val};`,
    );
    const utils = Object.keys(glass.blur).map(
      (name) =>
        `  .surface-glass-${name} {\n    backdrop-filter: blur(var(--surface-blur-${name}));\n    -webkit-backdrop-filter: blur(var(--surface-blur-${name}));\n  }`,
    );
    out += `
  /* Opt-In Glass Backdrop Blur Scale */
  :root {
${vars.join("\n")}
  }
${utils.join("\n")}
`;
  }

  if (glass.edgeFade) {
    const dirs = [
      {
        dir: "top",
        grad: "to bottom",
        stopA: "20%",
        mid: "color-mix(in oklch, TOKEN 70%, transparent) 60%",
        maskEnd: "35%",
      },
      {
        dir: "bottom",
        grad: "to top",
        stopA: "25%",
        mid: "color-mix(in oklch, TOKEN 80%, transparent) 55%, color-mix(in oklch, TOKEN 35%, transparent) 80%",
        maskEnd: "40%",
      },
      {
        dir: "left",
        grad: "to right",
        stopA: "20%",
        mid: "color-mix(in oklch, TOKEN 70%, transparent) 60%",
        maskEnd: "35%",
      },
      {
        dir: "right",
        grad: "to left",
        stopA: "25%",
        mid: "color-mix(in oklch, TOKEN 80%, transparent) 55%, color-mix(in oklch, TOKEN 35%, transparent) 80%",
        maskEnd: "40%",
      },
    ];
    const blocks: string[] = [];
    for (const [variant, blurVal] of Object.entries(glass.edgeFade)) {
      const token = variant === "default" ? "var(--background)" : `var(--${variant})`;
      const suffix = variant === "default" ? "" : `-${variant}`;
      for (const d of dirs) {
        blocks.push(`  .progressive-blur-${d.dir}${suffix} {
    background: linear-gradient(
      ${d.grad},
      ${token} 0%,
      ${token} ${d.stopA},
      ${d.mid.replaceAll("TOKEN", token)},
      transparent 100%
    );
    backdrop-filter: blur(${blurVal});
    -webkit-backdrop-filter: blur(${blurVal});
    mask-image: linear-gradient(${d.grad}, black ${d.maskEnd}, transparent 100%);
    -webkit-mask-image: linear-gradient(${d.grad}, black ${d.maskEnd}, transparent 100%);
  }`);
      }
    }
    out += `
  /* Opt-In Progressive Edge-Fade Masks */
${blocks.join("\n")}
`;
  }

  return out;
}

function renderLayersCss(layers: NormalizedSurfaceConfig["layers"]): string {
  if (!layers) return "";
  const vars = Object.entries(layers).map(([name, val]) => `    --surface-z-${name}: ${val};`);
  const utils = Object.keys(layers).map(
    (name) => `  .surface-z-${name} {\n    z-index: var(--surface-z-${name});\n  }`,
  );
  return `
  /* Opt-In Stacking Layers */
  :root {
${vars.join("\n")}
  }
${utils.join("\n")}
`;
}

function renderScrollbarCss(scrollbar: NormalizedSurfaceConfig["scrollbar"]): string {
  if (!scrollbar) return "";
  return `
  /* Opt-In Native Scrollbar Chrome */
  * {
    scrollbar-width: thin;
    scrollbar-color: var(--border) ${scrollbar.track};
  }

  *::-webkit-scrollbar {
    width: ${scrollbar.width};
    height: ${scrollbar.width};
  }

  *::-webkit-scrollbar-track {
    background: ${scrollbar.track};
    border-radius: var(--surface-radius-${scrollbar.radius});
  }

  *::-webkit-scrollbar-thumb {
    background-color: var(--border);
    border-radius: var(--surface-radius-${scrollbar.radius});
  }

  *::-webkit-scrollbar-thumb:hover {
    background-color: var(--muted-foreground);
  }
`;
}

function renderRolesCss(
  roles: NormalizedSurfaceConfig["roles"],
  cfg: NormalizedSurfaceConfig,
): string {
  if (!roles) return "";
  const blocks = Object.entries(roles).map(([name, def]) => {
    const props: string[] = [];
    if (def.radius) props.push(`    border-radius: var(--surface-radius-${def.radius});`);
    if (def.elevation) {
      if (cfg.elevation.custom && def.elevation in cfg.elevation.custom) {
        props.push(`    box-shadow: var(--surface-shadow-${def.elevation});`);
      } else if (cfg.elevation.mode === "drop") {
        props.push(`    filter: var(--surface-drop-${def.elevation});`);
      } else if (cfg.elevation.mode === "box") {
        props.push(`    box-shadow: var(--surface-shadow-${def.elevation});`);
      }
    }
    if (def.blur) {
      props.push(`    backdrop-filter: blur(var(--surface-blur-${def.blur}));`);
      props.push(`    -webkit-backdrop-filter: blur(var(--surface-blur-${def.blur}));`);
    }
    return `  [data-surface-role="${name}"] {\n${props.join("\n")}\n  }`;
  });
  return `
  /* Opt-In Semantic Surface Roles */
${blocks.join("\n")}
`;
}

function renderGeneratedCss(cfg: NormalizedSurfaceConfig): string {
  const stepNames = Object.keys(cfg.radiusSteps);
  const radiusLines = [
    `    --radius: ${cfg.radius};`,
    ...stepNames.map((name) => `    --surface-radius-${name}: ${cfg.radiusSteps[name]};`),
  ];

  const elevSummary =
    cfg.elevation.mode === "none"
      ? "none"
      : `${cfg.elevation.mode} (darkMode: ${cfg.elevation.darkMode})`;

  const optionalLineParts: string[] = [];
  if (cfg.glass?.blur) optionalLineParts.push(`glass: ${Object.keys(cfg.glass.blur).join("/")}`);
  if (cfg.layers) optionalLineParts.push(`layers: ${Object.keys(cfg.layers).join("/")}`);
  if (cfg.roles) optionalLineParts.push(`roles: ${Object.keys(cfg.roles).join("/")}`);
  if (cfg.elevation.custom) {
    optionalLineParts.push(`custom: ${Object.keys(cfg.elevation.custom).join("/")}`);
  }

  const shapeLabel = cfg.cornerShape
    ? cfg.cornerShape.startsWith("superellipse(")
      ? `${cfg.cornerShape} (progressive enhancement, Chromium-only)`
      : cfg.cornerShape
    : "rounded";

  const scopeNames = Object.keys(cfg.scopes);
  const manifestLines = [
    "/* ============================================================================",
    ` * SURFACE CONTRACT MANIFEST (Surface Compiler v${SURFACE_V2_SPEC_VERSION} — Do Not Edit)`,
    " * Layer:     @layer surface (Pure W3C CSS — zero host coupling)",
    ` * Anchor:    --radius: ${cfg.radius} (${stepNames.join(", ")}) | shape: ${shapeLabel}`,
    ` * Elevation: ${elevSummary} | zeroDefaultShadows: ${cfg.elevation.zeroDefaultShadows}`,
    ` * Borders:   default: ${cfg.borders.default} (severity: ${cfg.borders.severity}, width: ${cfg.borders.width})`,
    ...(optionalLineParts.length ? [` * Opt-In:    ${optionalLineParts.join(" | ")}`] : []),
    ` * Scopes:    ${scopeNames.length ? scopeNames.join(" | ") : "global"}`,
    " * Rules:     Use derived rounded-* and registered .surface-* utilities.",
    " *            Avoid rounded-[*], shadow-[*], dead shadow-*, z-[*], or dark:drop-shadow-none.",
    " * ============================================================================ */",
  ];

  const cornerBlock = cfg.cornerShape
    ? `
  @supports (corner-shape: ${cfg.cornerShape}) {
    :where([class*="rounded-"]:not(.rounded-none, .rounded-full)) {
      corner-shape: ${cfg.cornerShape};
    }
  }
`
    : "";

  const elevationBlock =
    cfg.elevation.mode === "box"
      ? renderBoxElevationCss(cfg.elevation.darkMode)
      : cfg.elevation.mode === "drop" && cfg.elevation.scale
        ? renderDropElevationCss(cfg.elevation.scale, cfg.elevation.darkMode)
        : "";

  return `${manifestLines.join("\n")}

@layer surface;

@layer surface {
  /* Single Radius Anchor & Derived Geometry Steps */
  :root {
${radiusLines.join("\n")}
  }
${elevationBlock}${renderCustomShadowsCss(cfg.elevation.custom)}${renderGlassCss(cfg.glass)}${renderLayersCss(cfg.layers)}${renderScrollbarCss(cfg.scrollbar)}${renderRolesCss(cfg.roles, cfg)}${cornerBlock}}
`;
}

function renderTailwindCss(cfg: NormalizedSurfaceConfig): string {
  const radiusBridge = Object.keys(cfg.radiusSteps).map(
    (name) => `  --radius-${name}: var(--surface-radius-${name});`,
  );

  const shadowSteps = ["2xs", "xs", "sm", "md", "lg", "xl", "2xl"];
  const shadowBridge = cfg.elevation.zeroDefaultShadows
    ? [...shadowSteps.map((s) => `  --shadow-${s}: none;`), "  --shadow: none;"]
    : cfg.elevation.mode === "box"
      ? [
          "  --shadow-2xs: var(--surface-shadow-xs);",
          "  --shadow-xs: var(--surface-shadow-xs);",
          "  --shadow-sm: var(--surface-shadow-sm);",
          "  --shadow: var(--surface-shadow-sm);",
          "  --shadow-md: var(--surface-shadow-md);",
          "  --shadow-lg: var(--surface-shadow-lg);",
        ]
      : [];

  const sections: string[] = [];

  if (cfg.elevation.mode === "drop" && cfg.elevation.scale) {
    sections.push(
      Object.keys(cfg.elevation.scale)
        .map((step) => `@utility surface-drop-${step} {\n  filter: var(--surface-drop-${step});\n}`)
        .join("\n\n"),
    );
  }

  if (cfg.glass?.blur) {
    sections.push(
      Object.keys(cfg.glass.blur)
        .map(
          (name) =>
            `@utility surface-glass-${name} {\n  backdrop-filter: blur(var(--surface-blur-${name}));\n  -webkit-backdrop-filter: blur(var(--surface-blur-${name}));\n}`,
        )
        .join("\n\n"),
    );
  }

  if (cfg.layers) {
    sections.push(
      Object.keys(cfg.layers)
        .map((name) => `@utility surface-z-${name} {\n  z-index: var(--surface-z-${name});\n}`)
        .join("\n\n"),
    );
  }

  return `/* Generated by Surface Compiler v${SURFACE_V2_SPEC_VERSION} — Do Not Edit */
/* Cycle-free Tailwind v4 adapter derived from design-system/surface.config.ts */

@theme inline {
${radiusBridge.join("\n")}${shadowBridge.length ? "\n\n" + shadowBridge.join("\n") : ""}
}
${sections.length ? "\n" + sections.join("\n\n") + "\n" : ""}`;
}

function buildContractSidecar(cfg: NormalizedSurfaceConfig): SurfaceContractSidecar {
  return {
    contractVersion: CONTRACT_VERSION,
    socket: "surface",
    specVersion: SURFACE_V2_SPEC_VERSION,
    radius: cfg.radius,
    radiusSteps: Object.keys(cfg.radiusSteps),
    cornerShape: cfg.cornerShape,
    elevation: {
      mode: cfg.elevation.mode,
      darkMode: cfg.elevation.darkMode,
      zeroDefaultShadows: cfg.elevation.zeroDefaultShadows,
      scaleSteps: cfg.elevation.scale ? Object.keys(cfg.elevation.scale) : [],
      custom: cfg.elevation.custom ? Object.keys(cfg.elevation.custom) : [],
    },
    borders: cfg.borders,
    glass: cfg.glass
      ? {
          blurSteps: cfg.glass.blur ? Object.keys(cfg.glass.blur) : [],
          edgeFadeVariants: cfg.glass.edgeFade ? Object.keys(cfg.glass.edgeFade) : [],
        }
      : null,
    layers: cfg.layers,
    scrollbarEnabled: Boolean(cfg.scrollbar),
    roles: cfg.roles ? Object.keys(cfg.roles) : [],
    tailwindV4Enabled: cfg.adapters.tailwindV4,
    scopes: cfg.scopes,
    ignorePaths: cfg.ignorePaths,
  };
}

/**
 * Pure, synchronous, browser-isomorphic Surface Compiler v2.0.
 * Compiles a Surface config into detached pure W3C CSS (`styles/surface/surface.generated.css`),
 * a `contractVersion: 1` sidecar (`styles/surface/surface.contract.json`), and an opt-in
 * Tailwind v4 adapter (`styles/surface/surface.tailwind.css`).
 */
export function compileSurfaceV2(
  rawConfig: SurfaceV2Config = {},
): CompileResult<ResolvedSurfaceV2IR> {
  const cfg = normalizeConfig(rawConfig);
  const files: Record<string, string> = {
    "styles/surface/surface.generated.css": renderGeneratedCss(cfg),
    "styles/surface/surface.contract.json": stableJsonStringify(buildContractSidecar(cfg)),
  };

  if (cfg.adapters.tailwindV4) {
    files["styles/surface/surface.tailwind.css"] = renderTailwindCss(cfg);
  }

  return {
    files: createVirtualFileMap(files),
    diagnostics: [],
    meta: {
      specVersion: SURFACE_V2_SPEC_VERSION,
      contractVersion: CONTRACT_VERSION,
      radius: cfg.radius,
      elevationMode: cfg.elevation.mode,
      borderDefault: cfg.borders.default,
    },
  };
}

const SURFACE_V2_KEYS = new Set([
  "radiusSteps",
  "cornerShape",
  "elevation",
  "borders",
  "glass",
  "layers",
  "scrollbar",
  "roles",
  "adapters",
  "scopes",
  "ignorePaths",
]);

/** Returns true when a raw surface config declares any Surface v2.0 feature. */
export function isSurfaceV2Config(rawConfig: unknown): rawConfig is SurfaceV2Config {
  if (!rawConfig || typeof rawConfig !== "object") return false;
  return Object.keys(rawConfig as Record<string, unknown>).some((k) => SURFACE_V2_KEYS.has(k));
}
