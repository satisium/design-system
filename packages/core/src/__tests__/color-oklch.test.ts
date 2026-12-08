import { describe, expect, it } from "vitest";
import {
  apcaContrast,
  clampOklchToSrgb,
  deriveActionStates,
  deriveNeutralScale,
  DesignSystemError,
  formatOklch,
  isInDisplayP3Gamut,
  isInSrgbGamut,
  parseOklch,
  solveHighContrastLightness,
  wcagContrastRatio,
} from "../index.js";

describe("OKLCH parser, gamut, WCAG 2.2, APCA, and high-contrast solver", () => {
  it("parses oklch(L C H), alpha, percentages, and angle units deterministically", () => {
    expect(parseOklch("oklch(0.985 0 0)")).toEqual({ l: 0.985, c: 0, h: 0, alpha: 1 });
    expect(parseOklch("oklch(64% 0.215 35.9deg / 50%)")).toEqual({
      l: 0.64,
      c: 0.215,
      h: 35.9,
      alpha: 0.5,
    });
    expect(parseOklch("oklch(0.5 0.1 0.5turn)")).toEqual({ l: 0.5, c: 0.1, h: 180, alpha: 1 });
    expect(formatOklch(parseOklch("oklch(0.640 0.215 35.9 / 0.14)"))).toBe(
      "oklch(0.640 0.215 35.9 / 0.14)",
    );
  });

  it("rejects malformed or out-of-range oklch() strings with DesignSystemError('INVALID_OKLCH')", () => {
    for (const bad of [
      "#ffffff",
      "rgb(0,0,0)",
      "oklch(1.5 0 0)",
      "oklch(0.5 -0.1 0)",
      "oklch(0.5 0.1 20 / 2)",
    ]) {
      try {
        parseOklch(bad);
        expect.fail(`Expected INVALID_OKLCH for "${bad}"`);
      } catch (err) {
        expect(err).toBeInstanceOf(DesignSystemError);
        expect((err as DesignSystemError).code).toBe("INVALID_OKLCH");
      }
    }
  });

  it("computes exact WCAG 2.2 contrast ratios and APCA polarity signs", () => {
    const white = parseOklch("oklch(1 0 0)");
    const black = parseOklch("oklch(0 0 0)");

    expect(wcagContrastRatio(black, white)).toBeCloseTo(21, 1);
    expect(wcagContrastRatio(white, white)).toBeCloseTo(1, 5);

    // APCA: dark text on light bg is positive (~+106); light text on dark bg is negative (~-108)
    expect(apcaContrast(black, white)).toBeGreaterThan(100);
    expect(apcaContrast(white, black)).toBeLessThan(-100);
  });

  it("distinguishes sRGB vs Display P3 gamuts and clamps out-of-sRGB chroma while preserving L and H", () => {
    const inSrgb = parseOklch("oklch(0.640 0.215 35.9)");
    expect(isInSrgbGamut(inSrgb)).toBe(true);
    expect(isInDisplayP3Gamut(inSrgb)).toBe(true);

    // Vivid P3 green: outside sRGB, inside Display P3
    const p3Only = parseOklch("oklch(0.75 0.26 145)");
    expect(isInSrgbGamut(p3Only)).toBe(false);
    expect(isInDisplayP3Gamut(p3Only)).toBe(true);

    const clamped = clampOklchToSrgb(p3Only);
    expect(clamped.l).toBe(p3Only.l);
    expect(clamped.h).toBe(p3Only.h);
    expect(clamped.c).toBeLessThan(p3Only.c);
    expect(isInSrgbGamut(clamped)).toBe(true);
  });

  it("binary-searches high-contrast lightness to guarantee >= 7.0:1 muted text and >= 3.0:1 borders while preserving hue", () => {
    const lightBg = parseOklch("oklch(0.985 0 0)");
    const sepiaBg = parseOklch("oklch(0.955 0.022 82)");
    const darkBg = parseOklch("oklch(0.135 0 0)");
    const dimBg = parseOklch("oklch(0.205 0.015 260)");

    const lightMuted = solveHighContrastLightness(
      parseOklch("oklch(0.460 0 0)"),
      lightBg,
      "light",
      7.0,
    );
    const lightBorder = solveHighContrastLightness(
      parseOklch("oklch(0.895 0 0)"),
      lightBg,
      "light",
      3.0,
    );
    expect(wcagContrastRatio(lightMuted, lightBg)).toBeGreaterThanOrEqual(7.0);
    expect(wcagContrastRatio(lightBorder, lightBg)).toBeGreaterThanOrEqual(3.0);
    expect(lightMuted.l).toBeLessThan(0.46);

    const sepiaMuted = solveHighContrastLightness(
      parseOklch("oklch(0.450 0.024 72)"),
      sepiaBg,
      "light",
      7.0,
    );
    expect(wcagContrastRatio(sepiaMuted, sepiaBg)).toBeGreaterThanOrEqual(7.0);
    expect(sepiaMuted.h).toBe(72);

    const darkMuted = solveHighContrastLightness(
      parseOklch("oklch(0.680 0 0)"),
      darkBg,
      "dark",
      7.0,
    );
    const darkBorder = solveHighContrastLightness(
      parseOklch("oklch(0.265 0 0)"),
      darkBg,
      "dark",
      3.0,
    );
    expect(wcagContrastRatio(darkMuted, darkBg)).toBeGreaterThanOrEqual(7.0);
    expect(wcagContrastRatio(darkBorder, darkBg)).toBeGreaterThanOrEqual(3.0);
    expect(darkMuted.l).toBeGreaterThan(0.68);

    const dimBorder = solveHighContrastLightness(
      parseOklch("oklch(0.320 0.018 260)"),
      dimBg,
      "dark",
      3.0,
    );
    expect(wcagContrastRatio(dimBorder, dimBg)).toBeGreaterThanOrEqual(3.0);
    expect(dimBorder.h).toBe(260);
  });

  it("generates valid in-gamut Gear 1 neutral scales and action states", () => {
    const scale = deriveNeutralScale("oklch(0.5 0.02 260)");
    expect(Object.keys(scale)).toHaveLength(11);
    for (const val of Object.values(scale)) {
      const parsed = parseOklch(val);
      expect(isInSrgbGamut(parsed)).toBe(true);
    }

    const states = deriveActionStates("oklch(0.640 0.215 35.9)");
    expect(parseOklch(states.base).l).toBeCloseTo(0.64, 3);
    expect(parseOklch(states.hover).l).toBeLessThan(0.64);
    expect(parseOklch(states.active).l).toBeLessThan(parseOklch(states.hover).l);
    expect(parseOklch(states.subtle).alpha).toBeCloseTo(0.12, 3);
  });
});
