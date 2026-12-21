import { SURFACE_SPEC_VERSION } from "../shared/constants.js";
import { mergeConfigChain } from "../shared/merge.js";
import { DesignSystemError, type CompileResult, type SurfaceConfig } from "../shared/types.js";
import { createVirtualFileMap } from "../shared/virtual-fs.js";

export const DEFAULT_SURFACE_RADIUS = "0.5rem" as const;

const UNSAFE_CSS_VALUE_RE = /[;{}\r\n]|\/\*|\*\/|@import|url\s*\(/i;

function validateSurfaceRadius(raw: unknown): string {
  if (typeof raw !== "string") {
    throw new DesignSystemError(
      "INVALID_SURFACE_RADIUS",
      "Surface radius must be a non-empty CSS length string.",
      "radius",
    );
  }
  const trimmed = raw.trim();
  if (trimmed.length === 0 || UNSAFE_CSS_VALUE_RE.test(trimmed)) {
    throw new DesignSystemError(
      "INVALID_SURFACE_RADIUS",
      `Invalid surface radius "${raw}": must be a single safe CSS length or calc() expression.`,
      "radius",
    );
  }
  return trimmed;
}

/**
 * @deprecated Use `compileSurfaceV2` (Surface Compiler v2.0) for new projects.
 * Thin static template generator for Surface v1.3 (`styles/surface.css`).
 */
export function compileSurface(
  resolvedChain: ReadonlyArray<SurfaceConfig | undefined | null> = [],
): CompileResult<{ readonly radius: string; readonly specVersion: typeof SURFACE_SPEC_VERSION }> {
  const merged = mergeConfigChain<Record<string, unknown>>(
    resolvedChain as ReadonlyArray<Record<string, unknown> | undefined | null>,
  );
  const rawRadius = "radius" in merged ? merged.radius : DEFAULT_SURFACE_RADIUS;
  const radius = validateSurfaceRadius(rawRadius);

  const css = `/* ============================================================================
 * SURFACE CONTRACT v1.3 (Static Shape & 1..N Mode-Aware Elevation — No Compiler)
 * Layer:  @layer surface (Pure W3C CSS — zero host coupling)
 * Anchor: --radius (shadcn-compatible single radius anchor)
 * Tokens: --surface-radius-sm/md/lg/xl, --surface-shadow-xs/sm/md/lg
 * Sync:   Automatically follows Color v1.6 \`color-scheme\` across all 1..N modes
 *         and arbitrary-depth inversions via light-dark() (+ legacy fallback).
 * ============================================================================ */

@layer surface;

@layer surface {
  /* 1. Single Radius Anchor & Derived Geometry Steps */
  :root {
    --radius: ${radius};
    --surface-radius-sm: calc(var(--radius) - 4px);
    --surface-radius-md: calc(var(--radius) - 2px);
    --surface-radius-lg: var(--radius);
    --surface-radius-xl: calc(var(--radius) + 4px);
  }

  /* 2. Modern Baseline (Chrome 123+, Safari 17.5+, Firefox 120+):
   *    Evaluates dynamically against each element's inherited \`color-scheme\`,
   *    giving every light-scheme mode (light, sepia) crisp drop shadows and
   *    every dark-scheme mode (dark, dim, midnight) deeper depth + 1px specular rim. */
  @supports (color: light-dark(black, white)) {
    :root {
      --surface-shadow-xs:
        0 1px 2px light-dark(oklch(0 0 0 / 0.05), oklch(0 0 0 / 0.35)),
        inset 0 1px 0 light-dark(transparent, oklch(1 0 0 / 0.06));
      --surface-shadow-sm:
        0 2px 5px light-dark(oklch(0 0 0 / 0.07), oklch(0 0 0 / 0.45)),
        0 1px 2px light-dark(oklch(0 0 0 / 0.04), transparent),
        inset 0 1px 0 light-dark(transparent, oklch(1 0 0 / 0.07));
      --surface-shadow-md:
        0 6px 16px light-dark(oklch(0 0 0 / 0.08), oklch(0 0 0 / 0.55)),
        0 2px 4px light-dark(oklch(0 0 0 / 0.04), transparent),
        inset 0 1px 0 light-dark(transparent, oklch(1 0 0 / 0.08));
      --surface-shadow-lg:
        0 14px 32px light-dark(oklch(0 0 0 / 0.10), oklch(0 0 0 / 0.65)),
        0 4px 10px light-dark(oklch(0 0 0 / 0.05), transparent),
        inset 0 1px 0 light-dark(transparent, oklch(1 0 0 / 0.10));
    }
  }

  /* 3. Legacy Browser Fallback (Safari <= 17.4, older WebViews) */
  @supports not (color: light-dark(black, white)) {
    :root {
      --surface-shadow-xs: 0 1px 2px oklch(0 0 0 / 0.05);
      --surface-shadow-sm: 0 1px 3px oklch(0 0 0 / 0.08), 0 1px 2px oklch(0 0 0 / 0.04);
      --surface-shadow-md: 0 4px 12px oklch(0 0 0 / 0.08), 0 2px 4px oklch(0 0 0 / 0.04);
      --surface-shadow-lg: 0 12px 28px oklch(0 0 0 / 0.10), 0 4px 10px oklch(0 0 0 / 0.05);
    }

    .dark,
    [data-theme="dark"] {
      --surface-shadow-xs: 0 1px 2px oklch(0 0 0 / 0.35), inset 0 1px 0 oklch(1 0 0 / 0.06);
      --surface-shadow-sm: 0 2px 6px oklch(0 0 0 / 0.45), inset 0 1px 0 oklch(1 0 0 / 0.07);
      --surface-shadow-md: 0 8px 20px oklch(0 0 0 / 0.55), inset 0 1px 0 oklch(1 0 0 / 0.08);
      --surface-shadow-lg: 0 16px 36px oklch(0 0 0 / 0.65), inset 0 1px 0 oklch(1 0 0 / 0.10);
    }

    .light,
    [data-theme="light"],
    [data-color-mode="light"],
    .dark [data-color-mode="invert"],
    [data-theme="dark"] [data-color-mode="invert"],
    [data-color-mode="dark"] [data-color-mode="invert"] {
      --surface-shadow-xs: 0 1px 2px oklch(0 0 0 / 0.05);
      --surface-shadow-sm: 0 1px 3px oklch(0 0 0 / 0.08), 0 1px 2px oklch(0 0 0 / 0.04);
      --surface-shadow-md: 0 4px 12px oklch(0 0 0 / 0.08), 0 2px 4px oklch(0 0 0 / 0.04);
      --surface-shadow-lg: 0 12px 28px oklch(0 0 0 / 0.10), 0 4px 10px oklch(0 0 0 / 0.05);
    }

    [data-color-mode="dark"],
    :where(:root:not(.dark, [data-theme="dark"])) [data-color-mode="invert"],
    .light [data-color-mode="invert"],
    [data-theme="light"] [data-color-mode="invert"],
    [data-color-mode="light"] [data-color-mode="invert"] {
      --surface-shadow-xs: 0 1px 2px oklch(0 0 0 / 0.35), inset 0 1px 0 oklch(1 0 0 / 0.06);
      --surface-shadow-sm: 0 2px 6px oklch(0 0 0 / 0.45), inset 0 1px 0 oklch(1 0 0 / 0.07);
      --surface-shadow-md: 0 8px 20px oklch(0 0 0 / 0.55), inset 0 1px 0 oklch(1 0 0 / 0.08);
      --surface-shadow-lg: 0 16px 36px oklch(0 0 0 / 0.65), inset 0 1px 0 oklch(1 0 0 / 0.10);
    }
  }
}
`;

  return {
    files: createVirtualFileMap({
      "styles/surface.css": css,
    }),
    diagnostics: [],
    meta: {
      radius,
      specVersion: SURFACE_SPEC_VERSION,
    },
  };
}
