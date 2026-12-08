import { DesignSystemError } from "../shared/types.js";
import type {
  CanonicalSpringParams,
  CubicBezierTuple,
  LinearStopPoint,
  MotionCurveInput,
  PerceptualSpringConfig,
  PhysicsSpringConfig,
  SolvedSpring,
  SpringConfig,
  SpringDampingRegime,
} from "./types.js";

/** Locked v1.6 numerical solver constants (docs/03-motion-spec.md §3.1). */
export const SPRING_SETTLE_POSITION_EPS = 0.001 as const;
export const SPRING_SETTLE_VELOCITY_EPS = 0.001 as const;
export const SPRING_PERCEPTUAL_THRESHOLD = 0.05 as const;
export const SPRING_RDP_EPSILON = 0.002 as const;
export const SPRING_RDP_MAX_POINTS = 32 as const;

const CRITICAL_ZETA_EPS = 1e-4;
const MAX_SOLVE_SECONDS = 10;
const STEP_SECONDS = 0.001; // 1ms exact analytical evaluation grid
const CUBIC_BEZIER_RE =
  /^cubic-bezier\(\s*([+-]?(?:\d+\.?\d*|\.\d+))\s*,\s*([+-]?(?:\d+\.?\d*|\.\d+))\s*,\s*([+-]?(?:\d+\.?\d*|\.\d+))\s*,\s*([+-]?(?:\d+\.?\d*|\.\d+))\s*\)$/i;

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  const rounded = Math.round(value * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function formatTrimmed(value: number, decimals: number): string {
  const fixed = roundTo(value, decimals)
    .toFixed(decimals)
    .replace(/\.?0+$/, "");
  return fixed === "-0" ? "0" : fixed;
}

function isPerceptualSpring(config: SpringConfig): config is PerceptualSpringConfig {
  return "visualDuration" in config && typeof config.visualDuration === "number";
}

function isPhysicsSpring(config: SpringConfig): config is PhysicsSpringConfig {
  return (
    "stiffness" in config &&
    typeof config.stiffness === "number" &&
    "damping" in config &&
    typeof config.damping === "number"
  );
}

/**
 * Normalizes physics `{ stiffness, damping, mass }` or perceptual `{ visualDuration, bounce, mass }`
 * into canonical `{ stiffness, damping, mass }` parameters.
 */
export function normalizeSpringParams(config: SpringConfig, path?: string): CanonicalSpringParams {
  if (isPerceptualSpring(config)) {
    const { visualDuration } = config;
    const bounce = config.bounce ?? 0;
    const mass = config.mass ?? 1;

    if (!Number.isFinite(visualDuration) || visualDuration <= 0 || visualDuration > 5) {
      throw new DesignSystemError(
        "INVALID_SPRING_PARAMS",
        `Spring visualDuration must be finite in (0, 5] seconds (received ${String(visualDuration)}).`,
        path,
      );
    }
    if (!Number.isFinite(bounce) || bounce <= -1 || bounce >= 1) {
      throw new DesignSystemError(
        "INVALID_SPRING_PARAMS",
        `Spring bounce must be finite in (-1, 1) (received ${String(bounce)}).`,
        path,
      );
    }
    if (!Number.isFinite(mass) || mass <= 0) {
      throw new DesignSystemError(
        "INVALID_SPRING_PARAMS",
        `Spring mass must be a positive finite number (received ${String(mass)}).`,
        path,
      );
    }

    const zeta = bounce >= 0 ? Math.max(0.05, 1 - bounce) : 1 / (1 + bounce);
    const omega0 = (2 * Math.PI) / visualDuration;
    const stiffness = roundTo(omega0 * omega0 * mass, 3);
    const damping = roundTo(2 * zeta * omega0 * mass, 3);
    return { stiffness, damping, mass: roundTo(mass, 4) };
  }

  if (isPhysicsSpring(config)) {
    const { stiffness, damping } = config;
    const mass = config.mass ?? 1;
    if (!Number.isFinite(stiffness) || stiffness <= 0) {
      throw new DesignSystemError(
        "INVALID_SPRING_PARAMS",
        `Spring stiffness must be a positive finite number (received ${String(stiffness)}).`,
        path,
      );
    }
    if (!Number.isFinite(damping) || damping <= 0) {
      throw new DesignSystemError(
        "INVALID_SPRING_PARAMS",
        `Spring damping must be a positive finite number (received ${String(damping)}).`,
        path,
      );
    }
    if (!Number.isFinite(mass) || mass <= 0) {
      throw new DesignSystemError(
        "INVALID_SPRING_PARAMS",
        `Spring mass must be a positive finite number (received ${String(mass)}).`,
        path,
      );
    }
    return { stiffness, damping, mass };
  }

  throw new DesignSystemError(
    "INVALID_SPRING_PARAMS",
    "Spring config must specify { stiffness, damping, mass? } or { visualDuration, bounce?, mass? }.",
    path,
  );
}

/**
 * Evaluates exact closed-form analytical displacement `x(t)` and velocity `v(t)` (units/s)
 * for `m x'' + c x' + k (x - 1) = 0`, `x(0) = 0`, `x'(0) = 0`.
 */
export function evaluateSpringAnalytical(
  params: CanonicalSpringParams,
  tSec: number,
): { readonly x: number; readonly v: number } {
  if (tSec <= 0) {
    return { x: 0, v: 0 };
  }

  const { stiffness: k, damping: c, mass: m } = params;
  const omega0 = Math.sqrt(k / m);
  const zeta = c / (2 * Math.sqrt(k * m));

  if (Math.abs(zeta - 1) <= CRITICAL_ZETA_EPS) {
    const exp = Math.exp(-omega0 * tSec);
    return {
      x: 1 - exp * (1 + omega0 * tSec),
      v: omega0 * omega0 * tSec * exp,
    };
  }

  if (zeta < 1) {
    const omegaD = omega0 * Math.sqrt(1 - zeta * zeta);
    const exp = Math.exp(-zeta * omega0 * tSec);
    const cos = Math.cos(omegaD * tSec);
    const sin = Math.sin(omegaD * tSec);
    const ratio = (zeta * omega0) / omegaD;
    return {
      x: 1 - exp * (cos + ratio * sin),
      v: exp * ((omega0 * omega0) / omegaD) * sin,
    };
  }

  // Overdamped (zeta > 1): strictly monotonic dual real-exponential decay
  const s = Math.sqrt(zeta * zeta - 1);
  const r1 = -omega0 * (zeta - s);
  const r2 = -omega0 * (zeta + s);
  const e1 = Math.exp(r1 * tSec);
  const e2 = Math.exp(r2 * tSec);
  const aCoeff = -(zeta + s) / (2 * s);
  const bCoeff = (zeta - s) / (2 * s);

  return {
    x: 1 + aCoeff * e1 + bCoeff * e2,
    v: (omega0 / (2 * s)) * (e1 - e2),
  };
}

function perpendicularDistance(
  pt: LinearStopPoint,
  lineStart: LinearStopPoint,
  lineEnd: LinearStopPoint,
): number {
  const dt = lineEnd.t - lineStart.t;
  const dy = lineEnd.y - lineStart.y;
  const lenSq = dt * dt + dy * dy;
  if (lenSq === 0) {
    return Math.hypot(pt.t - lineStart.t, pt.y - lineStart.y);
  }
  const num = Math.abs(dy * pt.t - dt * pt.y + lineEnd.t * lineStart.y - lineEnd.y * lineStart.t);
  return num / Math.sqrt(lenSq);
}

function rdpReduce(points: readonly LinearStopPoint[], epsilon: number): LinearStopPoint[] {
  if (points.length <= 2) {
    return [...points];
  }
  const first = points[0]!;
  const last = points[points.length - 1]!;
  let maxDist = -1;
  let maxIdx = 0;

  for (let i = 1; i < points.length - 1; i++) {
    const dist = perpendicularDistance(points[i]!, first, last);
    if (dist > maxDist) {
      maxDist = dist;
      maxIdx = i;
    }
  }

  if (maxDist > epsilon) {
    const left = rdpReduce(points.slice(0, maxIdx + 1), epsilon);
    const right = rdpReduce(points.slice(maxIdx), epsilon);
    return [...left.slice(0, -1), ...right];
  }

  return [first, last];
}

/** Decimates normalized spring samples using Ramer-Douglas-Peucker capped at `maxPoints`. */
export function decimateLinearPoints(
  samples: readonly LinearStopPoint[],
  epsilon: number = SPRING_RDP_EPSILON,
  maxPoints: number = SPRING_RDP_MAX_POINTS,
): LinearStopPoint[] {
  let reduced = rdpReduce(samples, epsilon);
  if (reduced.length <= maxPoints) {
    return reduced;
  }

  let lo = epsilon;
  let hi = 0.25;
  for (let i = 0; i < 20; i++) {
    const mid = (lo + hi) / 2;
    const candidate = rdpReduce(samples, mid);
    if (candidate.length <= maxPoints) {
      reduced = candidate;
      hi = mid;
    } else {
      lo = mid;
    }
  }
  return reduced.length <= maxPoints ? reduced : rdpReduce(samples, hi);
}

/** Formats decimated linear stop points into a W3C CSS `linear(...)` timing function string. */
export function formatLinearCss(points: readonly LinearStopPoint[]): string {
  const parts: string[] = [];
  for (let i = 0; i < points.length; i++) {
    const pt = points[i]!;
    if (i === 0) {
      parts.push("0");
    } else if (i === points.length - 1) {
      parts.push("1");
    } else {
      const yStr = formatTrimmed(pt.y, 3);
      const tPct = formatTrimmed(pt.t * 100, 1);
      parts.push(`${yStr} ${tPct}%`);
    }
  }
  return `linear(${parts.join(", ")})`;
}

function cubicBezierAxis(s: number, p1: number, p2: number): number {
  const inv = 1 - s;
  return 3 * inv * inv * s * p1 + 3 * inv * s * s * p2 + s * s * s;
}

function cubicBezierAxisDerivative(s: number, p1: number, p2: number): number {
  const inv = 1 - s;
  return 3 * inv * inv * p1 + 6 * inv * s * (p2 - p1) + 3 * s * s * (1 - p2);
}

function solveBezierParamForX(x: number, x1: number, x2: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  let s = x;
  for (let i = 0; i < 8; i++) {
    const err = cubicBezierAxis(s, x1, x2) - x;
    if (Math.abs(err) < 1e-7) return s;
    const deriv = cubicBezierAxisDerivative(s, x1, x2);
    if (Math.abs(deriv) < 1e-6) break;
    s = Math.min(1, Math.max(0, s - err / deriv));
  }
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 16; i++) {
    const mid = (lo + hi) / 2;
    if (cubicBezierAxis(mid, x1, x2) < x) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return (lo + hi) / 2;
}

function fitYForGivenX(
  targetSamples: readonly LinearStopPoint[],
  x1: number,
  x2: number,
  clampUnitY: boolean,
): { y1: number; y2: number; sse: number } {
  let a11 = 0;
  let a12 = 0;
  let a22 = 0;
  let rhs1 = 0;
  let rhs2 = 0;

  const sValues: number[] = [];
  for (const pt of targetSamples) {
    const s = solveBezierParamForX(pt.t, x1, x2);
    sValues.push(s);
    const inv = 1 - s;
    const b1 = 3 * inv * inv * s;
    const b2 = 3 * inv * s * s;
    const residual = pt.y - s * s * s;
    a11 += b1 * b1;
    a12 += b1 * b2;
    a22 += b2 * b2;
    rhs1 += b1 * residual;
    rhs2 += b2 * residual;
  }

  const det = a11 * a22 - a12 * a12;
  let y1 = 0.5;
  let y2 = 1;
  if (Math.abs(det) > 1e-12) {
    y1 = (rhs1 * a22 - rhs2 * a12) / det;
    y2 = (a11 * rhs2 - a12 * rhs1) / det;
  }

  const minY = clampUnitY ? 0 : -0.5;
  const maxY = clampUnitY ? 1 : 1.5;
  y1 = Math.min(maxY, Math.max(minY, y1));
  y2 = Math.min(maxY, Math.max(minY, y2));

  let sse = 0;
  for (let i = 0; i < targetSamples.length; i++) {
    const s = sValues[i]!;
    const pred = cubicBezierAxis(s, y1, y2);
    const diff = pred - targetSamples[i]!.y;
    sse += diff * diff;
  }
  return { y1, y2, sse };
}

/**
 * Deterministic least-squares `cubic-bezier(x1, y1, x2, y2)` fit over `[0, T_perceptual]`.
 * Strictly clamps `y1, y2` to `[0, 1]` when `clampUnitY` is true (all `zeta >= 1` springs).
 */
export function fitFallbackCubicBezier(
  targetSamples: readonly LinearStopPoint[],
  clampUnitY: boolean,
): CubicBezierTuple {
  let bestX1 = 0.22;
  let bestX2 = 0.36;
  let bestFit = fitYForGivenX(targetSamples, bestX1, bestX2, clampUnitY);

  // Coarse 11x11 grid search across [0, 1]^2
  for (let ix1 = 0; ix1 <= 10; ix1++) {
    const x1 = ix1 / 10;
    for (let ix2 = 0; ix2 <= 10; ix2++) {
      const x2 = ix2 / 10;
      const fit = fitYForGivenX(targetSamples, x1, x2, clampUnitY);
      if (fit.sse < bestFit.sse) {
        bestX1 = x1;
        bestX2 = x2;
        bestFit = fit;
      }
    }
  }

  // Deterministic coordinate-descent refinement
  for (const step of [0.05, 0.02, 0.01, 0.005, 0.002]) {
    let improved = true;
    while (improved) {
      improved = false;
      for (const dx1 of [-step, 0, step]) {
        for (const dx2 of [-step, 0, step]) {
          if (dx1 === 0 && dx2 === 0) continue;
          const cx1 = Math.min(1, Math.max(0, bestX1 + dx1));
          const cx2 = Math.min(1, Math.max(0, bestX2 + dx2));
          const fit = fitYForGivenX(targetSamples, cx1, cx2, clampUnitY);
          if (fit.sse + 1e-12 < bestFit.sse) {
            bestX1 = cx1;
            bestX2 = cx2;
            bestFit = fit;
            improved = true;
          }
        }
      }
    }
  }

  const y1 = clampUnitY ? Math.min(1, Math.max(0, roundTo(bestFit.y1, 3))) : roundTo(bestFit.y1, 3);
  const y2 = clampUnitY ? Math.min(1, Math.max(0, roundTo(bestFit.y2, 3))) : roundTo(bestFit.y2, 3);

  return [roundTo(bestX1, 3), y1, roundTo(bestX2, 3), y2] as const;
}

/** Formats a 4-tuple into a CSS `cubic-bezier(x1, y1, x2, y2)` string. */
export function formatCubicBezierCss(tuple: CubicBezierTuple): string {
  return `cubic-bezier(${formatTrimmed(tuple[0], 3)}, ${formatTrimmed(tuple[1], 3)}, ${formatTrimmed(tuple[2], 3)}, ${formatTrimmed(tuple[3], 3)})`;
}

/** Parses either a `[x1, y1, x2, y2]` tuple or `cubic-bezier(...)` string into a normalized tuple and CSS string. */
export function parseCubicBezierCurve(
  input: MotionCurveInput,
  path?: string,
): { readonly tuple: CubicBezierTuple; readonly css: string } {
  let values: readonly [number, number, number, number];
  if (typeof input === "string") {
    const match = CUBIC_BEZIER_RE.exec(input.trim());
    if (!match) {
      throw new DesignSystemError(
        "INVALID_CURVE",
        `Invalid curve "${input}". Expected cubic-bezier(x1, y1, x2, y2).`,
        path,
      );
    }
    values = [Number(match[1]!), Number(match[2]!), Number(match[3]!), Number(match[4]!)];
  } else if (Array.isArray(input) && input.length === 4) {
    values = [Number(input[0]), Number(input[1]), Number(input[2]), Number(input[3])];
  } else {
    throw new DesignSystemError(
      "INVALID_CURVE",
      "Curve must be a cubic-bezier(...) string or a 4-number tuple.",
      path,
    );
  }

  const [x1, y1, x2, y2] = values;
  if (!values.every((n) => Number.isFinite(n))) {
    throw new DesignSystemError(
      "INVALID_CURVE",
      "Curve control points must be finite numbers.",
      path,
    );
  }
  if (x1 < 0 || x1 > 1 || x2 < 0 || x2 > 1) {
    throw new DesignSystemError(
      "INVALID_CURVE",
      `cubic-bezier x1 (${x1}) and x2 (${x2}) must lie in [0, 1].`,
      path,
    );
  }

  const tuple: CubicBezierTuple = [roundTo(x1, 4), roundTo(y1, 4), roundTo(x2, 4), roundTo(y2, 4)];
  return { tuple, css: formatCubicBezierCss(tuple) };
}

/**
 * Solves a spring analytically across all three damping regimes using locked v1.6 constants,
 * returning settled duration, perceptual duration, RDP `linear(...)`, and least-squares `cubic-bezier(...)`.
 */
export function solveSpring(config: SpringConfig, path?: string): SolvedSpring {
  const params = normalizeSpringParams(config, path);
  const omega0 = Math.sqrt(params.stiffness / params.mass);
  const zeta = params.damping / (2 * Math.sqrt(params.stiffness * params.mass));

  const regime: SpringDampingRegime =
    Math.abs(zeta - 1) <= CRITICAL_ZETA_EPS
      ? "critically-damped"
      : zeta < 1
        ? "underdamped"
        : "overdamped";

  const isMonotonic = regime !== "underdamped";

  let perceptualMs: number | undefined;
  let settleMs = Math.round(MAX_SOLVE_SECONDS * 1000);
  let peak = 0;

  const maxSteps = Math.round(MAX_SOLVE_SECONDS / STEP_SECONDS);
  for (let step = 1; step <= maxSteps; step++) {
    const tSec = step * STEP_SECONDS;
    const { x, v } = evaluateSpringAnalytical(params, tSec);
    const val = isMonotonic ? Math.min(1, Math.max(0, x)) : x;

    if (val > peak) {
      peak = val;
    }

    if (perceptualMs === undefined && Math.abs(val - 1) <= SPRING_PERCEPTUAL_THRESHOLD) {
      perceptualMs = step;
    }

    if (
      Math.abs(x - 1) <= SPRING_SETTLE_POSITION_EPS &&
      Math.abs(v) <= SPRING_SETTLE_VELOCITY_EPS
    ) {
      settleMs = step;
      break;
    }
  }

  const resolvedPerceptualMs = perceptualMs ?? Math.min(settleMs, 300);
  const settleSec = settleMs / 1000;

  // Sample 256 uniform points over [0, T_settle] for RDP linear() decimation
  const sampleCount = 256;
  const rawSamples: LinearStopPoint[] = [];
  for (let i = 0; i <= sampleCount; i++) {
    const u = i / sampleCount;
    if (i === 0) {
      rawSamples.push({ t: 0, y: 0 });
    } else if (i === sampleCount) {
      rawSamples.push({ t: 1, y: 1 });
    } else {
      const { x } = evaluateSpringAnalytical(params, u * settleSec);
      const y = isMonotonic ? Math.min(1, Math.max(0, x)) : x;
      rawSamples.push({ t: u, y });
    }
  }

  const linearPoints = decimateLinearPoints(rawSamples, SPRING_RDP_EPSILON, SPRING_RDP_MAX_POINTS);
  const linearCss = formatLinearCss(linearPoints);

  // Sample 24 interior points over [0, T_perceptual] for least-squares cubic-bezier() fallback fit
  const perceptualSec = resolvedPerceptualMs / 1000;
  const endVal = evaluateSpringAnalytical(params, perceptualSec).x;
  const normScale = endVal > 1e-6 ? 1 / endVal : 1;
  const fitSamples: LinearStopPoint[] = [];
  const fitCount = 24;
  for (let i = 1; i < fitCount; i++) {
    const u = i / fitCount;
    const rawY = evaluateSpringAnalytical(params, u * perceptualSec).x * normScale;
    const y = isMonotonic ? Math.min(1, Math.max(0, rawY)) : rawY;
    fitSamples.push({ t: u, y });
  }

  const fallbackBezier = fitFallbackCubicBezier(fitSamples, isMonotonic);
  const fallbackBezierCss = formatCubicBezierCss(fallbackBezier);

  return {
    params,
    omega0: roundTo(omega0, 4),
    zeta: roundTo(zeta, 4),
    regime,
    peak: roundTo(isMonotonic ? Math.min(1, peak) : peak, 4),
    settleMs,
    perceptualMs: resolvedPerceptualMs,
    linearPoints,
    linearCss,
    fallbackBezier,
    fallbackBezierCss,
  };
}
