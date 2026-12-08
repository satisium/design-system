import { describe, expect, it } from "vitest";
import {
  compileColor,
  DesignSystemError,
  parseOklch,
  wcagContrastRatio,
  type ColorConfig,
  type ColorContractSidecar,
} from "../index.js";

function buildSpecReferenceConfig(): ColorConfig {
  return {
    preset: "neutral",
    standard: "shadcn",
    target: "react",
    scopeMode: "selectors",
    modeStrategy: "class",
    baseScope: "app",
    adapters: {
      tailwindV4: {
        enabled: true,
        lockPalette: true,
        allowBlackWhiteScrims: true,
      },
    },
    modes: {
      light: { scheme: "light", default: true, invertTo: "dark", prefersColorScheme: "light" },
      sepia: { scheme: "light", extendsMode: "light", invertTo: "dark" },
      dark: { scheme: "dark", invertTo: "light", prefersColorScheme: "dark" },
      dim: { scheme: "dark", extendsMode: "dark", invertTo: "light" },
    },
    tokens: {
      background: {
        light: "oklch(0.985 0 0)",
        sepia: "oklch(0.955 0.022 82)",
        dark: "oklch(0.135 0 0)",
        dim: "oklch(0.205 0.015 260)",
      },
      foreground: {
        light: "oklch(0.145 0 0)",
        sepia: "oklch(0.210 0.025 70)",
        dark: "oklch(0.965 0 0)",
        dim: "oklch(0.940 0.008 260)",
      },
      card: {
        light: "oklch(1.000 0 0)",
        sepia: "oklch(0.972 0.018 82)",
        dark: "oklch(0.165 0 0)",
        dim: "oklch(0.235 0.016 260)",
      },
      "card-foreground": { alias: "foreground" },
      popover: { alias: "card" },
      "popover-foreground": { alias: "foreground" },
      primary: {
        light: "oklch(0.180 0 0)",
        dark: "oklch(0.965 0 0)",
      },
      "primary-foreground": {
        light: "oklch(0.985 0 0)",
        dark: "oklch(0.145 0 0)",
      },
      secondary: {
        light: "oklch(0.945 0 0)",
        sepia: "oklch(0.915 0.024 80)",
        dark: "oklch(0.220 0 0)",
        dim: "oklch(0.275 0.018 260)",
      },
      "secondary-foreground": { alias: "foreground" },
      muted: { alias: "secondary" },
      "muted-foreground": {
        light: "oklch(0.460 0 0)",
        sepia: "oklch(0.450 0.024 72)",
        dark: "oklch(0.680 0 0)",
        dim: "oklch(0.710 0.012 260)",
      },
      accent: { alias: "secondary" },
      "accent-foreground": { alias: "foreground" },
      destructive: {
        light: "oklch(0.577 0.245 27.325)",
        dark: "oklch(0.637 0.237 25.331)",
      },
      "destructive-foreground": {
        light: "oklch(0.985 0 0)",
        dark: "oklch(0.985 0 0)",
      },
      border: {
        light: "oklch(0.895 0 0)",
        sepia: "oklch(0.855 0.024 80)",
        dark: "oklch(0.265 0 0)",
        dim: "oklch(0.320 0.018 260)",
      },
      input: { alias: "border" },
      ring: { alias: "primary" },
    },
    scopes: {
      app: {
        paths: ["src/app/(app)/**", "src/components/app/**"],
        exclusiveTokens: {
          "rail-bg": {
            light: "oklch(0.965 0 0)",
            sepia: "oklch(0.935 0.024 82)",
            dark: "oklch(0.115 0 0)",
            dim: "oklch(0.180 0.015 260)",
          },
        },
      },
      landing: {
        paths: ["src/app/(marketing)/**", "src/components/landing/**"],
        tokens: {
          primary: {
            light: "oklch(0.640 0.215 35.9)",
            dark: "oklch(0.655 0.215 35.9)",
          },
          "primary-foreground": {
            light: "oklch(0.985 0 0)",
            dark: "oklch(0.985 0 0)",
          },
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

describe("compileColor (Color Engine v1.6)", () => {
  it("compiles docs/01 §4.1 reference config with exact selector ordering, DVE, sibling resets, safety layer, sidecar, and tailwind adapter", () => {
    const result = compileColor([buildSpecReferenceConfig()]);
    const css = result.files["styles/color/color.generated.css"] ?? "";
    const sidecarRaw = result.files["styles/color/color.contract.json"] ?? "";
    const twCss = result.files["styles/color/color.tailwind.css"] ?? "";

    expect(Object.keys(result.files)).toEqual([
      "styles/color/color.contract.json",
      "styles/color/color.generated.css",
      "styles/color/color.tailwind.css",
    ]);

    // Pure W3C CSS core: zero Tailwind directives, zero Satisium brand strings, manifest <= 20 lines
    const manifestEndIdx = css.indexOf("*/");
    const manifestLines = css.slice(0, manifestEndIdx + 2).split("\n");
    expect(manifestLines.length).toBeLessThanOrEqual(20);
    expect(css).toContain("@layer color.base, color.safety;");
    expect(css).not.toMatch(/@theme/i);
    expect(css).not.toMatch(/@utility/i);
    expect(css).not.toMatch(/tailwindcss/i);
    expect(css).not.toMatch(/satisium/i);
    expect(twCss).not.toMatch(/satisium/i);

    // Dead-Variable Elimination: invariant aliases + destructive-foreground emit once on :root
    expect(css).toContain("--card-foreground: var(--foreground);");
    expect(css).toContain("--input: var(--border);");
    expect(css).toContain("--destructive-foreground: oklch(0.985 0 0);");

    // Sibling exclusive token initial resets
    expect(css).toContain("--hero-glow: initial;");
    expect(css).toContain("--rail-bg: initial;");

    // Strict root-before-subtree selector ordering across Tiers 3 -> 3b, 4 -> 4b, 5b -> 5c
    const tier3Root = css.indexOf(':is(.dark, [data-theme="dark"]),');
    const tier3Subtree = css.indexOf('[data-color-mode="dark"],');
    expect(tier3Root).toBeGreaterThan(-1);
    expect(tier3Subtree).toBeGreaterThan(tier3Root);

    const tier4Root = css.indexOf(':is(.light, [data-theme="light"]) [data-color-scope="landing"]');
    const tier4Subtree = css.indexOf('[data-color-mode="light"] [data-color-scope="landing"]');
    expect(tier4Root).toBeGreaterThan(tier3Subtree);
    expect(tier4Subtree).toBeGreaterThan(tier4Root);

    const tier5bRootInvert = css.indexOf(
      ':is(.dark, .dim, [data-theme="dark"], [data-theme="dim"]) [data-color-mode="invert"]:not([data-color-scope])',
    );
    const tier5cSubtreeInvert = css.indexOf(
      ':is([data-color-mode="light"], [data-color-mode="sepia"]) [data-color-mode="invert"]:not([data-color-scope])',
    );
    expect(tier5bRootInvert).toBeGreaterThan(tier4Subtree);
    expect(tier5cSubtreeInvert).toBeGreaterThan(tier5bRootInvert);

    // @layer color.safety: static oklch() literals (zero var() chains), root before subtree, forced-colors
    const safetyStart = css.indexOf("@layer color.safety {");
    const safetyCss = css.slice(safetyStart);
    expect(safetyCss).not.toContain("var(--");
    expect(safetyCss).not.toContain("!important");
    expect(safetyCss).toContain("@media (prefers-contrast: more)");
    expect(safetyCss).toContain("@media (forced-colors: active)");
    expect(safetyCss).toContain("--border: CanvasText;");
    expect(safetyCss).toContain("--ring: Highlight;");

    const safetyRootDark = safetyCss.indexOf(':is(.dark, [data-theme="dark"])');
    const safetySubDark = safetyCss.indexOf('[data-color-mode="dark"]');
    expect(safetyRootDark).toBeGreaterThan(-1);
    expect(safetySubDark).toBeGreaterThan(safetyRootDark);

    // Verify computed high-contrast muted-foreground (>= 7.0:1) and border/input (>= 3.0:1) for light mode
    const lightSafetyBlock = safetyCss.slice(
      safetyCss.indexOf(":root,"),
      safetyCss.indexOf(':is(.sepia, [data-theme="sepia"])'),
    );
    const mutedMatch = /--muted-foreground:\s*(oklch\([^)]+\));/.exec(lightSafetyBlock);
    const borderMatch = /--border:\s*(oklch\([^)]+\));/.exec(lightSafetyBlock);
    const inputMatch = /--input:\s*(oklch\([^)]+\));/.exec(lightSafetyBlock);
    expect(mutedMatch).not.toBeNull();
    expect(borderMatch).not.toBeNull();
    expect(inputMatch?.[1]).toBe(borderMatch?.[1]);
    const lightBg = parseOklch("oklch(0.985 0 0)");
    expect(wcagContrastRatio(parseOklch(mutedMatch![1]!), lightBg)).toBeGreaterThanOrEqual(7.0);
    expect(wcagContrastRatio(parseOklch(borderMatch![1]!), lightBg)).toBeGreaterThanOrEqual(3.0);

    // Sidecar contract JSON matches docs/01 §4.4
    const sidecar = JSON.parse(sidecarRaw) as ColorContractSidecar;
    expect(sidecar.contractVersion).toBe(1);
    expect(sidecar.socket).toBe("color");
    expect(sidecar.specVersion).toBe("1.6");
    expect(sidecar.standard).toBe("shadcn");
    expect(sidecar.modes).toEqual(["light", "sepia", "dark", "dim"]);
    expect(sidecar.invertEnabled).toBe(true);
    expect(sidecar.tailwindV4Enabled).toBe(true);
    expect(sidecar.allowBlackWhiteScrims).toBe(true);
    expect(sidecar.scopes["app"]).toEqual({
      paths: ["src/app/(app)/**", "src/components/app/**"],
      exclusiveTokens: ["rail-bg"],
    });
    expect(sidecar.scopes["landing"]).toEqual({
      paths: ["src/app/(marketing)/**", "src/components/landing/**"],
      exclusiveTokens: ["hero-glow"],
    });

    // Tailwind v4 adapter matches docs/01 §4.5
    expect(twCss).toContain("@theme inline {");
    expect(twCss).toContain("--color-*: initial;");
    expect(twCss).toContain("--color-transparent: transparent;");
    expect(twCss).toContain("--color-current: currentColor;");
    expect(twCss).toContain("--color-black: #000000;");
    expect(twCss).toContain("--color-white: #ffffff;");
    expect(twCss).toContain("--color-background: var(--background);");
    expect(twCss).toContain("--color-rail-bg: var(--rail-bg);");
    expect(twCss).toContain("--color-hero-glow: var(--hero-glow);");
  });

  it("emits zero unused mode or invert CSS for single-mode (1-mode) configs", () => {
    const singleMode: ColorConfig = {
      standard: "minimal",
      modes: {
        dark: { scheme: "dark", default: true },
      },
      tokens: {
        background: { dark: "oklch(0.135 0 0)" },
        foreground: { dark: "oklch(0.965 0 0)" },
        muted: { dark: "oklch(0.220 0 0)" },
        "muted-foreground": { dark: "oklch(0.680 0 0)" },
        accent: { dark: "oklch(0.250 0 0)" },
        "accent-foreground": { alias: "foreground" },
        border: { dark: "oklch(0.265 0 0)" },
      },
    };

    const result = compileColor([singleMode]);
    const css = result.files["styles/color/color.generated.css"] ?? "";
    const sidecar = JSON.parse(
      result.files["styles/color/color.contract.json"]!,
    ) as ColorContractSidecar;

    expect(result.files["styles/color/color.tailwind.css"]).toBeUndefined();
    expect(css).toContain("color-scheme: dark;");
    expect(css).not.toContain("[data-theme=");
    expect(css).not.toContain('[data-color-mode="dark"]');
    expect(css).not.toContain('[data-color-mode="invert"]');
    expect(sidecar.modes).toEqual(["dark"]);
    expect(sidecar.invertEnabled).toBe(false);
    expect(sidecar.tailwindV4Enabled).toBe(false);
  });

  it("supports modeStrategy: 'auto', opt-in scopeMode: 'scope', allowBlackWhiteScrims: false, and additive packs", () => {
    const base = buildSpecReferenceConfig();
    const autoScoped: ColorConfig = {
      ...base,
      modeStrategy: "auto",
      scopeMode: "scope",
      packs: ["status", "scrim"],
      adapters: {
        tailwindV4: {
          enabled: true,
          lockPalette: true,
          allowBlackWhiteScrims: false,
        },
      },
    };

    const result = compileColor([autoScoped]);
    const css = result.files["styles/color/color.generated.css"] ?? "";
    const twCss = result.files["styles/color/color.tailwind.css"] ?? "";
    const sidecar = JSON.parse(
      result.files["styles/color/color.contract.json"]!,
    ) as ColorContractSidecar;

    expect(css).toContain("@media (prefers-color-scheme: dark)");
    expect(css).toContain(
      '@scope (:is(.sepia, [data-theme="sepia"], [data-color-mode="sepia"])) to (:is([data-color-mode], [data-theme]))',
    );
    expect(css).toContain("--success:");
    expect(css).toContain("--scrim-heavy:");
    expect(twCss).not.toContain("--color-black:");
    expect(twCss).not.toContain("--color-white:");
    expect(sidecar.allowBlackWhiteScrims).toBe(false);
  });

  it("is byte-for-byte deterministic across repeated runs and scrambled input key order", () => {
    const cfgA = buildSpecReferenceConfig();
    const cfgB: ColorConfig = {
      ...cfgA,
      modes: {
        dim: cfgA.modes["dim"]!,
        dark: cfgA.modes["dark"]!,
        sepia: cfgA.modes["sepia"]!,
        light: cfgA.modes["light"]!,
      },
      tokens: Object.fromEntries(Object.entries(cfgA.tokens).reverse()),
    };

    const run1 = compileColor([cfgA]);
    const run2 = compileColor([cfgB]);
    expect(run1.files).toEqual(run2.files);
  });

  it("aborts loudly on alias cycles, extendsMode cycles, missing required tokens, and exclusive token collisions", () => {
    const aliasCycleCfg: ColorConfig = {
      standard: "none",
      modes: { light: { scheme: "light", default: true } },
      tokens: {
        a: { alias: "b" },
        b: { alias: "a" },
      },
    };
    expect(() => compileColor([aliasCycleCfg])).toThrowError(DesignSystemError);
    try {
      compileColor([aliasCycleCfg]);
    } catch (err) {
      expect((err as DesignSystemError).code).toBe("ALIAS_CYCLE");
      expect((err as DesignSystemError).message).toContain("a -> b -> a");
    }

    const modeCycleCfg: ColorConfig = {
      standard: "none",
      modes: {
        light: { scheme: "light", default: true, extendsMode: "sepia" },
        sepia: { scheme: "light", extendsMode: "light" },
      },
      tokens: { background: { light: "oklch(0.98 0 0)" } },
    };
    try {
      compileColor([modeCycleCfg]);
      expect.fail("Expected EXTENDS_MODE_CYCLE");
    } catch (err) {
      expect((err as DesignSystemError).code).toBe("EXTENDS_MODE_CYCLE");
    }

    const missingReqCfg: ColorConfig = {
      standard: "shadcn",
      modes: { light: { scheme: "light", default: true } },
      tokens: { background: { light: "oklch(0.98 0 0)" } },
    };
    try {
      compileColor([missingReqCfg]);
      expect.fail("Expected MISSING_REQUIRED_TOKEN");
    } catch (err) {
      expect((err as DesignSystemError).code).toBe("MISSING_REQUIRED_TOKEN");
    }

    const collisionCfg: ColorConfig = {
      standard: "none",
      modes: { light: { scheme: "light", default: true } },
      tokens: { brand: { light: "oklch(0.5 0.1 200)" } },
      scopes: {
        landing: {
          exclusiveTokens: { brand: { light: "oklch(0.6 0.1 200)" } },
        },
      },
    };
    try {
      compileColor([collisionCfg]);
      expect.fail("Expected EXCLUSIVE_TOKEN_COLLISION");
    } catch (err) {
      expect((err as DesignSystemError).code).toBe("EXCLUSIVE_TOKEN_COLLISION");
    }
  });

  it("emits non-blocking WCAG, APCA, and sRGB gamut diagnostics without mutating author values", () => {
    const cfg: ColorConfig = {
      standard: "minimal",
      modes: { light: { scheme: "light", default: true } },
      tokens: {
        background: { light: "oklch(0.985 0 0)" },
        foreground: { light: "oklch(0.800 0 0)" }, // intentionally low contrast
        muted: { light: "oklch(0.945 0 0)" },
        "muted-foreground": { light: "oklch(0.750 0 0)" },
        accent: { light: "oklch(0.750 0.26 145)" }, // Display P3 outside sRGB
        "accent-foreground": { light: "oklch(0.145 0 0)" },
        border: { light: "oklch(0.895 0 0)" },
      },
    };

    const result = compileColor([cfg]);
    const css = result.files["styles/color/color.generated.css"] ?? "";
    const codes = new Set(result.diagnostics.map((d) => d.code));

    expect(codes.has("WCAG_CONTRAST_LOW")).toBe(true);
    expect(codes.has("APCA_CONTRAST_LOW")).toBe(true);
    expect(codes.has("OUT_OF_SRGB_GAMUT")).toBe(true);
    // Author values are NEVER mutated silently
    expect(css).toContain("--foreground: oklch(0.800 0 0);");
    expect(css).toContain("--accent: oklch(0.750 0.26 145);");
  });
});
