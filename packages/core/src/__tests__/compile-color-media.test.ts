import { describe, expect, it } from "vitest";
import { compileColor, type ColorConfig } from "../index.js";

function buildAutoConfig(): ColorConfig {
  return {
    standard: "minimal",
    modeStrategy: "auto",
    scopeMode: "selectors",
    baseScope: "app",
    modes: {
      light: { scheme: "light", default: true, invertTo: "dark", prefersColorScheme: "light" },
      dark: { scheme: "dark", invertTo: "light", prefersColorScheme: "dark" },
    },
    tokens: {
      background: { light: "oklch(0.985 0 0)", dark: "oklch(0.135 0 0)" },
      foreground: { light: "oklch(0.145 0 0)", dark: "oklch(0.965 0 0)" },
      muted: { light: "oklch(0.945 0 0)", dark: "oklch(0.220 0 0)" },
      "muted-foreground": { light: "oklch(0.460 0 0)", dark: "oklch(0.680 0 0)" },
      accent: { alias: "muted" },
      "accent-foreground": { alias: "foreground" },
      border: { light: "oklch(0.895 0 0)", dark: "oklch(0.265 0 0)" },
    },
    scopes: {
      landing: {
        tokens: {
          background: { light: "oklch(0.970 0.015 80)", dark: "oklch(0.160 0.015 260)" },
        },
        exclusiveTokens: {
          "hero-glow": {
            light: "oklch(0.640 0.215 35.9 / 0.14)",
            dark: "oklch(0.655 0.215 35.9 / 0.24)",
          },
        },
      },
    },
  };
}

describe("compileColor modeStrategy: 'media' | 'auto' parity", () => {
  it("emits (0,1,0) :root:where(:not(...)) after Tier 2, OS media invert before Tier 5c, and OS media blocks in @layer color.safety", () => {
    const result = compileColor([buildAutoConfig()]);
    const css = result.files["styles/color/color.generated.css"] ?? "";

    // 1. Tier 2 @media uses :root:where(:not(...)) so specificity (0,1,0) ties :root and wins by source order
    const tier1Idx = css.indexOf('/* 1. Tier 1 — Base Scope ("app")');
    const tier2MediaSel = ":root:where(:not(.light, [data-theme], [data-color-mode]))";
    const tier2MediaIdx = css.indexOf(tier2MediaSel);
    const tier3Idx = css.indexOf("/* 3. Tier 3 — Explicit Runtime Modes");
    expect(tier2MediaIdx).toBeGreaterThan(tier1Idx);
    expect(tier2MediaIdx).toBeLessThan(tier3Idx);

    // 2. Tier 5 OS media invert emits after Tier 5a/5b and strictly BEFORE Tier 5c subtree-override invert
    const tier5Start = css.indexOf("/* 5. Tier 5 — Deterministic Subtree Inversion");
    const tier5cStart = css.indexOf("/* Tier 5c — Subtree-Override Invert");
    const tier5Slice = css.slice(tier5Start, tier5cStart);
    expect(tier5Slice).toContain("@media (prefers-color-scheme: dark)");
    expect(tier5Slice).toContain("color-scheme: light;");
    expect(tier5Slice).toContain("--background: oklch(0.985 0 0);");
    expect(tier5Slice).toContain("--hero-glow: oklch(0.640 0.215 35.9 / 0.14);");

    // 3. @layer color.safety emits OS media blocks for both 6a (before 6b) and 6c invert (before 6d)
    const safetyCss = css.slice(css.indexOf("@layer color.safety {"));
    const tier6bIdx = safetyCss.indexOf("/* 6b. Subtree mode overrides");
    const tier6cIdx = safetyCss.indexOf("/* 6c. Root-theme invert");
    const safety6aSlice = safetyCss.slice(0, tier6bIdx);
    const safety6cSlice = safetyCss.slice(tier6cIdx);

    expect(safety6aSlice).toContain("@media (prefers-color-scheme: dark)");
    expect(safety6aSlice).toContain(tier2MediaSel);
    expect(safety6cSlice).toContain("@media (prefers-color-scheme: dark)");
    const mediaInvertIdx = safety6cSlice.indexOf("@media (prefers-color-scheme: dark)");
    const subtreeInvertIdx = safety6cSlice.indexOf(
      ':is([data-color-mode="light"]) [data-color-mode="invert"]',
    );
    expect(mediaInvertIdx).toBeGreaterThan(-1);
    expect(subtreeInvertIdx).toBeGreaterThan(mediaInvertIdx);
  });
});
