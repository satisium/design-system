import { DesignSystemError } from "../shared/types.js";
import type { ColorScheme, OklchColor } from "./types.js";

export interface LinearRgb {
  readonly r: number;
  readonly g: number;
  readonly b: number;
}

const OKLCH_RE = /^oklch\(\s*([^\s/]+)\s+([^\s/]+)\s+([^\s/]+)(?:\s*\/\s*([^\s/]+))?\s*\)$/i;

const NUMBER_RE = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i;
const PERCENT_RE = /^([+-]?(?:\d+\.?\d*|\.\d+))%$/;
const ANGLE_RE = /^([+-]?(?:\d+\.?\d*|\.\d+))(deg|rad|grad|turn)?$/i;

const GAMUT_EPSILON = 1e-6;

function clamp01(value: number): number {
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

function normalizeHue(deg: number): number {
  const mod = deg % 360;
  return mod < 0 ? mod + 360 : mod === 0 ? 0 : mod;
}

function formatNumber(value: number, decimals: number): string {
  const fixed = value.toFixed(decimals);
  const cleaned = fixed.replace(/\.?0+$/, "");
  return cleaned === "-0" ? "0" : cleaned;
}

/** Parses a strict CSS `oklch(L C H)` or `oklch(L C H / A)` literal into normalized numeric channels. */
export function parseOklch(input: string, path?: string): OklchColor {
  if (typeof input !== "string") {
    throw new DesignSystemError("INVALID_OKLCH", "OKLCH value must be a string.", path);
  }
  const trimmed = input.trim();
  const match = OKLCH_RE.exec(trimmed);
  if (!match) {
    throw new DesignSystemError(
      "INVALID_OKLCH",
      `Invalid oklch() literal "${input}". Expected oklch(L C H) or oklch(L C H / A).`,
      path,
    );
  }

  const rawL = match[1]!;
  const rawC = match[2]!;
  const rawH = match[3]!;
  const rawA = match[4];

  // Lightness: 0..1 or 0%..100%
  let l: number;
  const lPct = PERCENT_RE.exec(rawL);
  if (lPct) {
    l = Number(lPct[1]!) / 100;
  } else if (NUMBER_RE.test(rawL)) {
    l = Number(rawL);
  } else {
    throw new DesignSystemError("INVALID_OKLCH", `Invalid OKLCH lightness "${rawL}".`, path);
  }
  if (!Number.isFinite(l) || l < 0 || l > 1) {
    throw new DesignSystemError(
      "INVALID_OKLCH",
      `OKLCH lightness "${rawL}" out of range [0, 1].`,
      path,
    );
  }

  // Chroma: >= 0 or 0%..100% (100% = 0.4 per CSS Color 4)
  let c: number;
  const cPct = PERCENT_RE.exec(rawC);
  if (cPct) {
    c = (Number(cPct[1]!) / 100) * 0.4;
  } else if (NUMBER_RE.test(rawC)) {
    c = Number(rawC);
  } else {
    throw new DesignSystemError("INVALID_OKLCH", `Invalid OKLCH chroma "${rawC}".`, path);
  }
  if (!Number.isFinite(c) || c < 0 || c > 0.5) {
    throw new DesignSystemError(
      "INVALID_OKLCH",
      `OKLCH chroma "${rawC}" out of valid range [0, 0.5].`,
      path,
    );
  }

  // Hue: degrees, rad, grad, turn
  const hMatch = ANGLE_RE.exec(rawH);
  if (!hMatch) {
    throw new DesignSystemError("INVALID_OKLCH", `Invalid OKLCH hue "${rawH}".`, path);
  }
  const hNum = Number(hMatch[1]!);
  const hUnit = (hMatch[2] ?? "deg").toLowerCase();
  let hDeg: number;
  if (hUnit === "deg") {
    hDeg = hNum;
  } else if (hUnit === "rad") {
    hDeg = (hNum * 180) / Math.PI;
  } else if (hUnit === "grad") {
    hDeg = hNum * 0.9;
  } else {
    hDeg = hNum * 360;
  }
  if (!Number.isFinite(hDeg)) {
    throw new DesignSystemError("INVALID_OKLCH", `Invalid OKLCH hue "${rawH}".`, path);
  }
  const h = c === 0 ? 0 : normalizeHue(hDeg);

  // Optional Alpha: 0..1 or 0%..100%
  let alpha = 1;
  if (rawA !== undefined) {
    const aPct = PERCENT_RE.exec(rawA);
    if (aPct) {
      alpha = Number(aPct[1]!) / 100;
    } else if (NUMBER_RE.test(rawA)) {
      alpha = Number(rawA);
    } else {
      throw new DesignSystemError("INVALID_OKLCH", `Invalid OKLCH alpha "${rawA}".`, path);
    }
    if (!Number.isFinite(alpha) || alpha < 0 || alpha > 1) {
      throw new DesignSystemError(
        "INVALID_OKLCH",
        `OKLCH alpha "${rawA}" out of range [0, 1].`,
        path,
      );
    }
  }

  return { l, c, h, alpha };
}

/** Formats an OklchColor deterministically as a CSS `oklch(...)` string. */
export function formatOklch(color: OklchColor): string {
  const lStr = color.l.toFixed(3);
  const cVal = color.c < 0.0005 ? 0 : color.c;
  const cStr = cVal === 0 ? "0" : formatNumber(cVal, 3);
  const hStr = cVal === 0 ? "0" : formatNumber(normalizeHue(color.h), 3);
  if (color.alpha < 1) {
    return `oklch(${lStr} ${cStr} ${hStr} / ${formatNumber(color.alpha, 3)})`;
  }
  return `oklch(${lStr} ${cStr} ${hStr})`;
}

/** Converts OKLCH to Linear sRGB using Björn Ottosson's exact OKLab matrices. */
export function oklchToLinearSrgb(color: OklchColor): LinearRgb {
  const hRad = (color.h * Math.PI) / 180;
  const a = color.c * Math.cos(hRad);
  const b = color.c * Math.sin(hRad);

  const lPrime = color.l + 0.3963377774 * a + 0.2158037573 * b;
  const mPrime = color.l - 0.1055613458 * a - 0.0638541728 * b;
  const sPrime = color.l - 0.0894841775 * a - 1.291485548 * b;

  const l3 = lPrime * lPrime * lPrime;
  const m3 = mPrime * mPrime * mPrime;
  const s3 = sPrime * sPrime * sPrime;

  return {
    r: 4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3,
    g: -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3,
    b: -0.0041960863 * l3 - 0.7034186147 * m3 + 1.707614701 * s3,
  };
}

/** Converts Linear sRGB to Linear Display P3 (D65, CSS Color 4 matrix). */
export function linearSrgbToLinearP3(rgb: LinearRgb): LinearRgb {
  return {
    r: 0.8224619687 * rgb.r + 0.1775380313 * rgb.g,
    g: 0.0331941989 * rgb.r + 0.9668058011 * rgb.g,
    b: 0.0170826307 * rgb.r + 0.0723974407 * rgb.g + 0.9105199286 * rgb.b,
  };
}

/** Returns true if the OKLCH color lies inside the sRGB gamut. */
export function isInSrgbGamut(color: OklchColor): boolean {
  const rgb = oklchToLinearSrgb(color);
  return (
    rgb.r >= -GAMUT_EPSILON &&
    rgb.r <= 1 + GAMUT_EPSILON &&
    rgb.g >= -GAMUT_EPSILON &&
    rgb.g <= 1 + GAMUT_EPSILON &&
    rgb.b >= -GAMUT_EPSILON &&
    rgb.b <= 1 + GAMUT_EPSILON
  );
}

/** Returns true if the OKLCH color lies inside the Display P3 gamut. */
export function isInDisplayP3Gamut(color: OklchColor): boolean {
  const p3 = linearSrgbToLinearP3(oklchToLinearSrgb(color));
  return (
    p3.r >= -GAMUT_EPSILON &&
    p3.r <= 1 + GAMUT_EPSILON &&
    p3.g >= -GAMUT_EPSILON &&
    p3.g <= 1 + GAMUT_EPSILON &&
    p3.b >= -GAMUT_EPSILON &&
    p3.b <= 1 + GAMUT_EPSILON
  );
}

/** Maps an out-of-gamut OKLCH color into sRGB by binary-searching chroma while preserving L and H. */
export function clampOklchToSrgb(color: OklchColor): OklchColor {
  const l = clamp01(color.l);
  const candidate: OklchColor = { l, c: Math.max(0, color.c), h: color.h, alpha: color.alpha };
  if (candidate.c === 0 || isInSrgbGamut(candidate)) {
    return candidate;
  }

  let lo = 0;
  let hi = candidate.c;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (isInSrgbGamut({ l, c: mid, h: candidate.h, alpha: candidate.alpha })) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  const c = lo < 0.0005 ? 0 : Math.floor(lo * 10000) / 10000;
  return { l, c, h: c === 0 ? 0 : candidate.h, alpha: candidate.alpha };
}

function linearChannelToSrgb(c: number): number {
  const clamped = clamp01(c);
  if (clamped <= 0.0031308) {
    return 12.92 * clamped;
  }
  return 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
}

function compositeLinearRgb(fg: LinearRgb, fgAlpha: number, bg: LinearRgb): LinearRgb {
  const a = clamp01(fgAlpha);
  return {
    r: clamp01(fg.r) * a + clamp01(bg.r) * (1 - a),
    g: clamp01(fg.g) * a + clamp01(bg.g) * (1 - a),
    b: clamp01(fg.b) * a + clamp01(bg.b) * (1 - a),
  };
}

/** Computes WCAG 2.2 relative luminance Y in [0, 1] from an OKLCH color (sRGB gamut-clamped). */
export function relativeLuminance(color: OklchColor): number {
  const rgb = oklchToLinearSrgb(clampOklchToSrgb(color));
  return 0.2126 * clamp01(rgb.r) + 0.7152 * clamp01(rgb.g) + 0.0722 * clamp01(rgb.b);
}

/** Computes WCAG 2.2 contrast ratio in [1, 21], alpha-compositing foreground over background if alpha < 1. */
export function wcagContrastRatio(fg: OklchColor, bg: OklchColor): number {
  const bgRgb = oklchToLinearSrgb(clampOklchToSrgb(bg));
  const fgRgbRaw = oklchToLinearSrgb(clampOklchToSrgb(fg));
  const fgRgb = fg.alpha < 1 ? compositeLinearRgb(fgRgbRaw, fg.alpha, bgRgb) : fgRgbRaw;

  const yFg = 0.2126 * clamp01(fgRgb.r) + 0.7152 * clamp01(fgRgb.g) + 0.0722 * clamp01(fgRgb.b);
  const yBg = 0.2126 * clamp01(bgRgb.r) + 0.7152 * clamp01(bgRgb.g) + 0.0722 * clamp01(bgRgb.b);

  const lighter = Math.max(yFg, yBg);
  const darker = Math.min(yFg, yBg);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Computes signed APCA-W3 (0.0.98G-4g) perceptual lightness contrast (Lc).
 * Positive values indicate dark text on light background; negative values indicate light text on dark background.
 */
export function apcaContrast(fg: OklchColor, bg: OklchColor): number {
  const bgRgb = oklchToLinearSrgb(clampOklchToSrgb(bg));
  const fgRgbRaw = oklchToLinearSrgb(clampOklchToSrgb(fg));
  const fgRgb = fg.alpha < 1 ? compositeLinearRgb(fgRgbRaw, fg.alpha, bgRgb) : fgRgbRaw;

  const sRfg = linearChannelToSrgb(fgRgb.r);
  const sGfg = linearChannelToSrgb(fgRgb.g);
  const sBfg = linearChannelToSrgb(fgRgb.b);
  const sRbg = linearChannelToSrgb(bgRgb.r);
  const sGbg = linearChannelToSrgb(bgRgb.g);
  const sBbg = linearChannelToSrgb(bgRgb.b);

  let yTxt =
    Math.pow(sRfg, 2.4) * 0.2126729 +
    Math.pow(sGfg, 2.4) * 0.7151522 +
    Math.pow(sBfg, 2.4) * 0.072175;
  let yBg =
    Math.pow(sRbg, 2.4) * 0.2126729 +
    Math.pow(sGbg, 2.4) * 0.7151522 +
    Math.pow(sBbg, 2.4) * 0.072175;

  const blkThrs = 0.022;
  const blkClmp = 1.414;
  if (yTxt <= blkThrs) yTxt += Math.pow(blkThrs - yTxt, blkClmp);
  if (yBg <= blkThrs) yBg += Math.pow(blkThrs - yBg, blkClmp);

  if (Math.abs(yBg - yTxt) < 0.0005) {
    return 0;
  }

  if (yBg > yTxt) {
    const sapc = (Math.pow(yBg, 0.56) - Math.pow(yTxt, 0.57)) * 1.14;
    return sapc < 0.1 ? 0 : (sapc - 0.027) * 100;
  }

  const sapc = (Math.pow(yBg, 0.65) - Math.pow(yTxt, 0.62)) * 1.14;
  return sapc > -0.1 ? 0 : (sapc + 0.027) * 100;
}

/**
 * Deterministic per-cell high-contrast solver (Color v1.6 §3.5).
 * Binary-searches lightness L (0.001 precision) preserving original hue H and sRGB-clamped chroma C:
 * - Darkens L toward 0 for `scheme: "light"`
 * - Brightens L toward 1 for `scheme: "dark"`
 */
export function solveHighContrastLightness(
  target: OklchColor,
  background: OklchColor,
  scheme: ColorScheme,
  minContrast: number,
): OklchColor {
  const start = clampOklchToSrgb(target);
  if (wcagContrastRatio(start, background) >= minContrast) {
    return start;
  }

  if (scheme === "light") {
    let lo = 0;
    let hi = start.l;
    for (let i = 0; i < 20; i++) {
      const mid = (lo + hi) / 2;
      const cand = clampOklchToSrgb({ l: mid, c: target.c, h: target.h, alpha: target.alpha });
      if (wcagContrastRatio(cand, background) >= minContrast) {
        lo = mid;
      } else {
        hi = mid;
      }
    }
    const safeL = Math.max(0, Math.floor(lo * 1000) / 1000);
    return clampOklchToSrgb({ l: safeL, c: target.c, h: target.h, alpha: target.alpha });
  }

  let lo = start.l;
  let hi = 1;
  for (let i = 0; i < 20; i++) {
    const mid = (lo + hi) / 2;
    const cand = clampOklchToSrgb({ l: mid, c: target.c, h: target.h, alpha: target.alpha });
    if (wcagContrastRatio(cand, background) >= minContrast) {
      hi = mid;
    } else {
      lo = mid;
    }
  }
  const safeL = Math.min(1, Math.ceil(hi * 1000) / 1000);
  return clampOklchToSrgb({ l: safeL, c: target.c, h: target.h, alpha: target.alpha });
}

const DEFAULT_NEUTRAL_STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const;

/** Gear 1 build-time helper: derives a perceptually uniform OKLCH neutral ramp around a seed hue/chroma. */
export function deriveNeutralScale(
  seed: string | OklchColor,
  steps: readonly number[] = DEFAULT_NEUTRAL_STEPS,
): Record<string, string> {
  const parsed = typeof seed === "string" ? parseOklch(seed, "seed") : seed;
  const maxC = Math.min(parsed.c, 0.04);
  const scale: Record<string, string> = {};

  for (const step of steps) {
    const t = clamp01(step / 1000);
    // Lightness spans 0.985 (step 0) down to 0.115 (step 1000)
    const l = 0.985 - t * 0.87;
    // Bell-curve chroma taper so extremes stay clean while midtones keep subtle seed tint
    const chromaWeight = Math.sin(t * Math.PI);
    const clamped = clampOklchToSrgb({
      l,
      c: maxC * chromaWeight,
      h: parsed.h,
      alpha: 1,
    });
    scale[String(step)] = formatOklch(clamped);
  }
  return scale;
}

/** Gear 1 build-time helper: derives static OKLCH action states (`base`, `hover`, `active`, `subtle`) from a primary color. */
export function deriveActionStates(primary: string | OklchColor): {
  readonly base: string;
  readonly hover: string;
  readonly active: string;
  readonly subtle: string;
} {
  const parsed = typeof primary === "string" ? parseOklch(primary, "primary") : primary;
  const isLight = parsed.l >= 0.6;
  const hoverL = isLight ? clamp01(parsed.l - 0.05) : clamp01(parsed.l + 0.05);
  const activeL = isLight ? clamp01(parsed.l - 0.1) : clamp01(parsed.l + 0.1);

  return {
    base: formatOklch(clampOklchToSrgb(parsed)),
    hover: formatOklch(clampOklchToSrgb({ ...parsed, l: hoverL })),
    active: formatOklch(clampOklchToSrgb({ ...parsed, l: activeL })),
    subtle: formatOklch(clampOklchToSrgb({ ...parsed, alpha: 0.12 })),
  };
}
