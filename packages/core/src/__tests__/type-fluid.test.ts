import { describe, expect, it } from "vitest";
import { compileFluidClamp, compileTypeSize, DesignSystemError } from "../index.js";

describe("UI Typography v1.9 fluid clamp math & WCAG 1.4.4 audit", () => {
  it("matches docs/02-typography-spec.md §5.2 golden clamp outputs verbatim", () => {
    const appH1 = compileTypeSize({ min: 1.75, max: 2.25, unit: "svi" }, [375, 1280], "tags.h1");
    expect(appH1.cssValue).toBe("clamp(1.75rem, calc(1.5428rem + 0.884svi), 2.25rem)");
    expect(appH1.diagnostics).toEqual([]);

    const landingH1 = compileTypeSize(
      { min: 2.25, max: 3.5, unit: "svi" },
      [375, 1280],
      "scopes.landing.h1",
    );
    expect(landingH1.cssValue).toBe("clamp(2.25rem, calc(1.7320rem + 2.210svi), 3.5rem)");
    expect(landingH1.diagnostics).toEqual([]);

    const heroDisplay = compileTypeSize(
      { min: 2.75, max: 4.5, unit: "svi" },
      [375, 1280],
      "roles.heroDisplay",
    );
    expect(heroDisplay.cssValue).toBe("clamp(2.75rem, calc(2.0249rem + 3.094svi), 4.5rem)");
    expect(heroDisplay.diagnostics).toEqual([]);
  });

  it("supports static rem numbers, equal min===max simplification, and opt-in cqi container units", () => {
    expect(compileTypeSize(0.9375).cssValue).toBe("0.9375rem");
    expect(compileTypeSize({ min: 1.25, max: 1.25, unit: "cqi" }).cssValue).toBe("1.25rem");

    const cardFluid = compileFluidClamp({ min: 1.0, max: 1.5, unit: "cqi" }, [320, 960]);
    expect(cardFluid.cssValue).toContain("cqi");
    expect(cardFluid.unit).toBe("cqi");
    expect(cardFluid.diagnostics).toEqual([]);
  });

  it("emits non-blocking WCAG 1.4.4 warnings when max/min > 2.5 or intercept <= 0", () => {
    const extreme = compileFluidClamp(
      { min: 1.0, max: 4.0, unit: "svi" },
      [375, 1280],
      "roles.giant",
    );
    const codes = new Set(extreme.diagnostics.map((d) => d.code));
    expect(codes.has("WCAG_FLUID_RATIO_EXCEEDED")).toBe(true);
    expect(codes.has("WCAG_FLUID_INTERCEPT_NON_POSITIVE")).toBe(true);
    expect(extreme.cssValue).toMatch(/^clamp\(1rem, calc\(.+svi - .+rem\), 4rem\)$/);
  });

  it("rejects invalid sizes and fluid ranges with DesignSystemError", () => {
    expect(() => compileTypeSize(0)).toThrow(DesignSystemError);
    expect(() => compileFluidClamp({ min: 2.0, max: 1.5 })).toThrow(DesignSystemError);
    expect(() => compileFluidClamp({ min: 1.0, max: 1.5 }, [1280, 375])).toThrow(DesignSystemError);
  });
});
