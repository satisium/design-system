import { DesignSystemError, type Diagnostic } from "../shared/types.js";
import type { FluidSizeSpec, FluidUnit, TypeSizeSpec } from "./types.js";

export const DEFAULT_FLUID_RANGE_PX: readonly [number, number] = [375, 1280] as const;

export interface CompiledFluidSize {
  readonly cssValue: string;
  readonly isFluid: boolean;
  readonly unit?: FluidUnit;
  readonly ratio: number;
  readonly interceptRem?: number;
  readonly diagnostics: readonly Diagnostic[];
}

function formatRemTrimmed(value: number): string {
  const fixed = value.toFixed(4).replace(/\.?0+$/, "");
  return fixed === "-0" ? "0" : fixed;
}

/**
 * Compiles a fixed `rem` number or zoom-safe `svi` / `cqi` fluid size spec into CSS,
 * running the WCAG 1.4.4 compile-time audit (`max / min <= 2.5` and `interceptRem > 0`).
 */
export function compileTypeSize(
  spec: TypeSizeSpec,
  fluidRangePx: readonly [number, number] = DEFAULT_FLUID_RANGE_PX,
  path?: string,
): CompiledFluidSize {
  if (typeof spec === "number") {
    if (!Number.isFinite(spec) || spec <= 0) {
      throw new DesignSystemError(
        "INVALID_FONT_SIZE",
        `Font size must be a positive finite rem number (received ${String(spec)}).`,
        path,
      );
    }
    return {
      cssValue: `${formatRemTrimmed(spec)}rem`,
      isFluid: false,
      ratio: 1,
      diagnostics: [],
    };
  }

  return compileFluidClamp(spec, fluidRangePx, path);
}

/** Compiles a FluidSizeSpec into `clamp(minRem, calc(interceptRem + slopeUnit), maxRem)`. */
export function compileFluidClamp(
  spec: FluidSizeSpec,
  fluidRangePx: readonly [number, number] = DEFAULT_FLUID_RANGE_PX,
  path?: string,
): CompiledFluidSize {
  const [rangeMinPx, rangeMaxPx] = fluidRangePx;
  if (
    !Number.isFinite(rangeMinPx) ||
    !Number.isFinite(rangeMaxPx) ||
    rangeMinPx <= 0 ||
    rangeMaxPx <= rangeMinPx
  ) {
    throw new DesignSystemError(
      "INVALID_FLUID_RANGE",
      `fluidRangePx must be [minPx, maxPx] with 0 < minPx < maxPx (received [${rangeMinPx}, ${rangeMaxPx}]).`,
      "fluidRangePx",
    );
  }

  const { min, max } = spec;
  const unit: FluidUnit = spec.unit ?? "svi";
  if (unit !== "svi" && unit !== "cqi") {
    throw new DesignSystemError(
      "INVALID_FLUID_UNIT",
      `Unsupported fluid unit "${String(unit)}". Expected "svi" or "cqi".`,
      path,
    );
  }

  if (!Number.isFinite(min) || !Number.isFinite(max) || min <= 0 || max <= 0 || max < min) {
    throw new DesignSystemError(
      "INVALID_FLUID_SIZE",
      `Fluid size requires 0 < min <= max (received min=${min}, max=${max}).`,
      path,
    );
  }

  if (min === max) {
    return {
      cssValue: `${formatRemTrimmed(min)}rem`,
      isFluid: false,
      unit,
      ratio: 1,
      diagnostics: [],
    };
  }

  const vMinRem = rangeMinPx / 16;
  const vMaxRem = rangeMaxPx / 16;
  const slope = (max - min) / (vMaxRem - vMinRem);
  const interceptRem = min - slope * vMinRem;
  const ratio = max / min;

  const diagnostics: Diagnostic[] = [];
  if (ratio > 2.5) {
    diagnostics.push({
      level: "warning",
      code: "WCAG_FLUID_RATIO_EXCEEDED",
      message: `Fluid ratio ${ratio.toFixed(2)}x (${min}rem -> ${max}rem) exceeds 2.5x WCAG 1.4.4 zoom guidance.`,
      path,
    });
  }
  if (interceptRem <= 0) {
    diagnostics.push({
      level: "warning",
      code: "WCAG_FLUID_INTERCEPT_NON_POSITIVE",
      message: `Fluid clamp intercept (${interceptRem.toFixed(4)}rem) is <= 0; 200% browser text zoom may fail WCAG 1.4.4.`,
      path,
    });
  }

  const slopeCoeff = (slope * 100).toFixed(3);
  const preferred =
    interceptRem >= 0
      ? `calc(${interceptRem.toFixed(4)}rem + ${slopeCoeff}${unit})`
      : `calc(${slopeCoeff}${unit} - ${Math.abs(interceptRem).toFixed(4)}rem)`;

  return {
    cssValue: `clamp(${formatRemTrimmed(min)}rem, ${preferred}, ${formatRemTrimmed(max)}rem)`,
    isFluid: true,
    unit,
    ratio,
    interceptRem,
    diagnostics,
  };
}
