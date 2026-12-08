import { DesignSystemError } from "../shared/types.js";
import type { ColorPackName, ColorScheme } from "./types.js";

export type SchemeTokenMap = Readonly<Record<string, Readonly<Record<ColorScheme, string>>>>;

export const COLOR_PACKS: Readonly<Record<ColorPackName, SchemeTokenMap>> = {
  status: {
    success: {
      light: "oklch(0.520 0.143 150)",
      dark: "oklch(0.700 0.155 150)",
    },
    "success-foreground": {
      light: "oklch(0.985 0 0)",
      dark: "oklch(0.145 0 0)",
    },
    "success-subtle": {
      light: "oklch(0.950 0.035 150)",
      dark: "oklch(0.220 0.040 150)",
    },
    warning: {
      light: "oklch(0.640 0.135 75)",
      dark: "oklch(0.760 0.158 78)",
    },
    "warning-foreground": {
      light: "oklch(0.165 0 0)",
      dark: "oklch(0.145 0 0)",
    },
    "warning-subtle": {
      light: "oklch(0.955 0.040 82)",
      dark: "oklch(0.240 0.045 78)",
    },
    info: {
      light: "oklch(0.540 0.152 250)",
      dark: "oklch(0.710 0.145 248)",
    },
    "info-foreground": {
      light: "oklch(0.985 0 0)",
      dark: "oklch(0.145 0 0)",
    },
    "info-subtle": {
      light: "oklch(0.945 0.027 250)",
      dark: "oklch(0.225 0.040 250)",
    },
  },
  charts: {
    "chart-1": {
      light: "oklch(0.620 0.190 35)",
      dark: "oklch(0.680 0.185 35)",
    },
    "chart-2": {
      light: "oklch(0.580 0.102 185)",
      dark: "oklch(0.690 0.121 185)",
    },
    "chart-3": {
      light: "oklch(0.470 0.107 240)",
      dark: "oklch(0.660 0.145 245)",
    },
    "chart-4": {
      light: "oklch(0.740 0.151 85)",
      dark: "oklch(0.780 0.155 85)",
    },
    "chart-5": {
      light: "oklch(0.630 0.185 315)",
      dark: "oklch(0.710 0.175 315)",
    },
  },
  sidebar: {
    sidebar: {
      light: "oklch(0.970 0 0)",
      dark: "oklch(0.155 0 0)",
    },
    "sidebar-foreground": {
      light: "oklch(0.165 0 0)",
      dark: "oklch(0.955 0 0)",
    },
    "sidebar-primary": {
      light: "oklch(0.180 0 0)",
      dark: "oklch(0.965 0 0)",
    },
    "sidebar-primary-foreground": {
      light: "oklch(0.985 0 0)",
      dark: "oklch(0.145 0 0)",
    },
    "sidebar-accent": {
      light: "oklch(0.935 0 0)",
      dark: "oklch(0.225 0 0)",
    },
    "sidebar-accent-foreground": {
      light: "oklch(0.165 0 0)",
      dark: "oklch(0.955 0 0)",
    },
    "sidebar-border": {
      light: "oklch(0.895 0 0)",
      dark: "oklch(0.265 0 0)",
    },
    "sidebar-ring": {
      light: "oklch(0.180 0 0)",
      dark: "oklch(0.965 0 0)",
    },
  },
  scrim: {
    "scrim-subtle": {
      light: "oklch(0.145 0 0 / 0.35)",
      dark: "oklch(0.050 0 0 / 0.55)",
    },
    "scrim-heavy": {
      light: "oklch(0.145 0 0 / 0.65)",
      dark: "oklch(0.050 0 0 / 0.80)",
    },
  },
};

/** Resolves enabled additive packs into a flat scheme-indexed token map (zero tokens if packs is empty). */
export function resolveColorPacks(packs: readonly ColorPackName[] | undefined): SchemeTokenMap {
  if (!packs || packs.length === 0) {
    return {};
  }
  const merged: Record<string, Readonly<Record<ColorScheme, string>>> = {};
  for (const name of packs) {
    const pack = COLOR_PACKS[name];
    if (!pack) {
      throw new DesignSystemError(
        "UNKNOWN_COLOR_PACK",
        `Unknown color pack "${String(name)}". Expected one of: status, charts, sidebar, scrim.`,
        "packs",
      );
    }
    for (const [tokenName, schemeMap] of Object.entries(pack)) {
      merged[tokenName] = schemeMap;
    }
  }
  return merged;
}
