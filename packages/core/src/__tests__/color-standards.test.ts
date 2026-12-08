import { describe, expect, it } from "vitest";
import {
  COLOR_PACKS,
  DesignSystemError,
  isInSrgbGamut,
  parseOklch,
  resolveColorPacks,
  resolveColorStandard,
} from "../index.js";

describe("Color standards registry & additive packs", () => {
  it("resolves built-in shadcn, minimal, none, and custom standards", () => {
    const shadcn = resolveColorStandard("shadcn");
    expect(shadcn.name).toBe("shadcn");
    expect(shadcn.requiredTokens).toContain("background");
    expect(shadcn.requiredTokens).toContain("destructive-foreground");
    expect(shadcn.requiredTokens).toContain("ring");

    const minimal = resolveColorStandard("minimal");
    expect(minimal.requiredTokens).toHaveLength(7);

    expect(resolveColorStandard("none").requiredTokens).toEqual([]);
    expect(resolveColorStandard(undefined).requiredTokens).toEqual([]);

    const custom = resolveColorStandard({ name: "acme", requiredTokens: ["surface", "ink"] });
    expect(custom.name).toBe("acme");
    expect(custom.requiredTokens).toEqual(["surface", "ink"]);
  });

  it("rejects unknown standards and packs loudly", () => {
    expect(() => resolveColorStandard("bogus" as "shadcn")).toThrow(DesignSystemError);
    expect(() => resolveColorPacks(["bogus" as "status"])).toThrow(DesignSystemError);
  });

  it("emits zero pack tokens when packs is empty and valid OKLCH literals for every built-in pack", () => {
    expect(resolveColorPacks([])).toEqual({});
    expect(resolveColorPacks(undefined)).toEqual({});

    for (const [packName, tokens] of Object.entries(COLOR_PACKS)) {
      const resolved = resolveColorPacks([packName as keyof typeof COLOR_PACKS]);
      expect(Object.keys(resolved)).toEqual(Object.keys(tokens));
      for (const schemeMap of Object.values(resolved)) {
        expect(isInSrgbGamut(parseOklch(schemeMap.light))).toBe(true);
        expect(isInSrgbGamut(parseOklch(schemeMap.dark))).toBe(true);
      }
    }
  });
});
