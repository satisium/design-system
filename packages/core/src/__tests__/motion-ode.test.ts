import { describe, expect, it } from "vitest";
import {
  DesignSystemError,
  evaluateSpringAnalytical,
  normalizeSpringParams,
  parseCubicBezierCurve,
  solveSpring,
  SPRING_RDP_MAX_POINTS,
} from "../index.js";

describe("Motion v1.6 closed-form analytical ODE spring solver & curve fitting", () => {
  it("solves all three damping regimes (underdamped, critically damped, overdamped) accurately", () => {
    // Underdamped: apple-fluid snappy (k=420, c=32, m=1)
    const snappy = solveSpring({ stiffness: 420, damping: 32, mass: 1 });
    expect(snappy.regime).toBe("underdamped");
    expect(snappy.zeta).toBeCloseTo(0.7807, 3);
    expect(snappy.peak).toBeCloseTo(1.0197, 3);
    expect(snappy.perceptualMs).toBeGreaterThanOrEqual(155);
    expect(snappy.perceptualMs).toBeLessThanOrEqual(165);
    expect(snappy.settleMs).toBeGreaterThan(snappy.perceptualMs);
    expect(snappy.linearPoints.length).toBeLessThanOrEqual(SPRING_RDP_MAX_POINTS);
    expect(snappy.linearCss).toMatch(/^linear\(0, .*, 1\)$/);

    // Critically damped: zeta = 1 exactly (k=400, c=40, m=1)
    const critical = solveSpring({ stiffness: 400, damping: 40, mass: 1 });
    expect(critical.regime).toBe("critically-damped");
    expect(critical.zeta).toBe(1);
    expect(critical.peak).toBeLessThanOrEqual(1);
    expect(critical.linearPoints.every((p) => p.y >= 0 && p.y <= 1)).toBe(true);
    expect(critical.fallbackBezier[1]).toBeGreaterThanOrEqual(0);
    expect(critical.fallbackBezier[1]).toBeLessThanOrEqual(1);
    expect(critical.fallbackBezier[3]).toBeGreaterThanOrEqual(0);
    expect(critical.fallbackBezier[3]).toBeLessThanOrEqual(1);

    // Overdamped: apple-fluid drawer (k=320, c=36, m=1, zeta = 1.0062)
    const drawer = solveSpring({ stiffness: 320, damping: 36, mass: 1 });
    expect(drawer.regime).toBe("overdamped");
    expect(drawer.zeta).toBeCloseTo(1.0062, 3);
    expect(drawer.peak).toBeLessThanOrEqual(1);
    expect(drawer.perceptualMs).toBeLessThan(300);
    // Strictly monotonic zero overshoot across both linear() and cubic-bezier() fallback
    for (let i = 1; i < drawer.linearPoints.length; i++) {
      expect(drawer.linearPoints[i]!.y).toBeGreaterThanOrEqual(drawer.linearPoints[i - 1]!.y);
    }
    expect(drawer.fallbackBezier[1]).toBeLessThanOrEqual(1);
    expect(drawer.fallbackBezier[3]).toBeLessThanOrEqual(1);
  });

  it("satisfies exact analytical initial conditions and locked settling thresholds at T_settle", () => {
    const params = { stiffness: 280, damping: 30, mass: 1 };
    expect(evaluateSpringAnalytical(params, 0)).toEqual({ x: 0, v: 0 });

    const solved = solveSpring(params);
    const atSettle = evaluateSpringAnalytical(params, solved.settleMs / 1000);
    expect(Math.abs(atSettle.x - 1)).toBeLessThanOrEqual(0.001);
    expect(Math.abs(atSettle.v)).toBeLessThanOrEqual(0.001);
  });

  it("normalizes perceptual { visualDuration, bounce } springs deterministically", () => {
    const crit = normalizeSpringParams({ visualDuration: 0.25, bounce: 0 });
    expect(crit.mass).toBe(1);
    expect(crit.stiffness).toBeCloseTo(((2 * Math.PI) / 0.25) ** 2, 1);
    expect(solveSpring(crit).regime).toBe("critically-damped");

    const bouncy = solveSpring({ visualDuration: 0.3, bounce: 0.25 });
    expect(bouncy.regime).toBe("underdamped");
    expect(bouncy.peak).toBeGreaterThan(1.01);

    const heavy = solveSpring({ visualDuration: 0.3, bounce: -0.25 });
    expect(heavy.regime).toBe("overdamped");
    expect(heavy.peak).toBeLessThanOrEqual(1);
  });

  it("caps RDP linear() decimation at <= 32 points even for highly underdamped springs", () => {
    const veryBouncy = solveSpring({ stiffness: 500, damping: 10, mass: 1 });
    expect(veryBouncy.linearPoints.length).toBeLessThanOrEqual(32);
    expect(veryBouncy.linearPoints[0]).toEqual({ t: 0, y: 0 });
    expect(veryBouncy.linearPoints[veryBouncy.linearPoints.length - 1]).toEqual({ t: 1, y: 1 });
  });

  it("parses cubic-bezier strings and tuples and rejects invalid spring or curve inputs", () => {
    expect(parseCubicBezierCurve("cubic-bezier(0.22, 1, 0.36, 1)")).toEqual({
      tuple: [0.22, 1, 0.36, 1],
      css: "cubic-bezier(0.22, 1, 0.36, 1)",
    });
    expect(parseCubicBezierCurve([0.65, 0, 0.35, 1])).toEqual({
      tuple: [0.65, 0, 0.35, 1],
      css: "cubic-bezier(0.65, 0, 0.35, 1)",
    });

    expect(() => parseCubicBezierCurve("ease-in-out")).toThrow(DesignSystemError);
    expect(() => parseCubicBezierCurve([1.5, 0, 0.5, 1])).toThrow(DesignSystemError);
    expect(() => normalizeSpringParams({ stiffness: 0, damping: 20 })).toThrow(DesignSystemError);
    expect(() => normalizeSpringParams({ visualDuration: 0.2, bounce: 1 })).toThrow(
      DesignSystemError,
    );
  });
});
