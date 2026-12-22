import { describe, expect, it } from "vitest";
import {
  compileType,
  validateColorPreset,
  validateMotionPreset,
  validateSurfacePreset,
  validateSystemComposition,
  validateSystemPresetPack,
  validateTypePreset,
  type ColorConfig,
  type MotionConfig,
  type TypeConfig,
  type TypeContractSidecar,
} from "../index.js";

function validColorPreset(): ColorConfig {
  return {
    preset: "neutral",
    standard: "shadcn",
    modes: {
      light: { scheme: "light", default: true, invertTo: "dark" },
      dark: { scheme: "dark", invertTo: "light" },
    },
    tokens: {
      background: { light: "oklch(0.985 0 0)", dark: "oklch(0.135 0 0)" },
      foreground: { light: "oklch(0.145 0 0)", dark: "oklch(0.965 0 0)" },
      card: { light: "oklch(1.000 0 0)", dark: "oklch(0.165 0 0)" },
      "card-foreground": { alias: "foreground" },
      popover: { alias: "card" },
      "popover-foreground": { alias: "foreground" },
      primary: { light: "oklch(0.180 0 0)", dark: "oklch(0.965 0 0)" },
      "primary-foreground": { light: "oklch(0.985 0 0)", dark: "oklch(0.145 0 0)" },
      secondary: { light: "oklch(0.945 0 0)", dark: "oklch(0.220 0 0)" },
      "secondary-foreground": { alias: "foreground" },
      muted: { alias: "secondary" },
      "muted-foreground": { light: "oklch(0.460 0 0)", dark: "oklch(0.680 0 0)" },
      accent: { alias: "secondary" },
      "accent-foreground": { alias: "foreground" },
      destructive: { light: "oklch(0.500 0.195 27.325)", dark: "oklch(0.520 0.195 25.331)" },
      "destructive-foreground": { light: "oklch(0.985 0 0)", dark: "oklch(0.985 0 0)" },
      border: { light: "oklch(0.895 0 0)", dark: "oklch(0.265 0 0)" },
      input: { alias: "border" },
      ring: { alias: "primary" },
    },
  };
}

function validTypePreset(): TypeConfig {
  return {
    preset: "neo-grotesk",
    fonts: {
      sans: { hostVar: "--font-inter", fallback: "system-ui, sans-serif" },
      mono: { hostVar: "--font-geist-mono", fallback: "ui-monospace, monospace" },
    },
    tags: {
      h1: { font: "sans", size: { min: 1.75, max: 2.25, unit: "svi" }, leading: 1.12, weight: 600 },
      h2: {
        font: "sans",
        size: { min: 1.375, max: 1.625, unit: "svi" },
        leading: 1.2,
        weight: 600,
      },
      h3: { font: "sans", size: 1.125, leading: 1.25, weight: 600 },
      h4: { font: "sans", size: 1.0, leading: 1.3, weight: 600 },
      h5: { font: "sans", size: 0.9375, leading: 1.35, weight: 600 },
      h6: { font: "sans", size: 0.875, leading: 1.4, weight: 600 },
      p: { font: "sans", size: 0.9375, leading: 1.6, weight: 400 },
      small: { font: "sans", size: 0.75, leading: 1.4, weight: 400 },
      code: { font: "mono", size: 0.875, leading: 1.5, weight: 400 },
      input: { font: "sans", size: 0.875, leading: 1.4, iosZoomSafe: true },
    },
    roles: {
      "title-sm": { font: "sans", size: 1.0, leading: 1.25, weight: 600 },
      "body-sm": { font: "sans", size: 0.875, leading: 1.45, weight: 400 },
      "body-xs": { font: "sans", size: 0.75, leading: 1.4, weight: 400 },
      "mono-sm": { font: "mono", size: 0.8125, leading: 1.4, weight: 400 },
      label: { font: "sans", size: 0.875, leading: 1.2, weight: 500, trim: true },
      caption: { font: "sans", size: 0.75, leading: 1.4, weight: 400 },
      eyebrow: {
        font: "mono",
        size: 0.75,
        leading: 1.2,
        weight: 500,
        transform: "uppercase",
        trim: true,
      },
    },
  };
}

function validMotionPreset(): MotionConfig {
  return {
    preset: "apple-fluid",
    springs: {
      snappy: { stiffness: 420, damping: 32, mass: 1 },
      smooth: { stiffness: 280, damping: 30, mass: 1 },
      drawer: { stiffness: 320, damping: 36, mass: 1 },
    },
    curves: {
      out: "cubic-bezier(0.22, 1, 0.36, 1)",
      inOut: "cubic-bezier(0.65, 0, 0.35, 1)",
    },
    intents: {
      instant: { durationMs: 90, curve: "out" },
      micro: { durationMs: 135, curve: "out", pressScale: 0.97 },
      surface: { spring: "snappy", scale: 0.96, distancePx: 6 },
      overlay: { spring: "smooth" },
      drawer: { spring: "drawer" },
      layout: { spring: "snappy" },
    },
  };
}

describe("Shared pure-JSON preset conformance validator (validate-preset.ts)", () => {
  it("validates a conforming 4-socket Full System Pack and computes machine-verified badges", () => {
    const res = validateSystemPresetPack(
      {
        color: validColorPreset(),
        type: validTypePreset(),
        motion: validMotionPreset(),
        surface: { radius: "0.5rem" },
      },
      { marketplace: true },
    );

    expect(res.valid).toBe(true);
    expect(res.errors).toEqual([]);
    expect(res.badges).toContain("shadcn-ready");
    expect(res.badges).toContain("2 Modes");
    expect(res.badges).toContain("WCAG AA");
    expect(res.badges).toContain("WCAG 1.4.4 Fluid");
    expect(res.badges).toContain("Reduced-Motion Safe");
    expect(res.badges).toContain("0 KB JS");
  });

  it("rejects non-declarative JS functions and inlined .woff2 data URIs", () => {
    const withFn = { ...validColorPreset(), hack: () => "xss" };
    const colorRes = validateColorPreset(withFn);
    expect(colorRes.valid).toBe(false);
    expect(colorRes.errors.some((e) => e.code === "NON_DECLARATIVE_VALUE")).toBe(true);

    const withDataUri = {
      ...validTypePreset(),
      fonts: {
        ...validTypePreset().fonts,
        sans: {
          family: "Bad",
          files: [{ src: "data:font/woff2;base64,AAAA" }],
          fallback: "sans-serif",
        },
      },
    };
    const typeRes = validateTypePreset(withDataUri);
    expect(typeRes.valid).toBe(false);
    expect(typeRes.errors.some((e) => e.code === "INLINED_FONT_BINARY_FORBIDDEN")).toBe(true);
  });

  it("enforces strict Marketplace Publish Gate rules for color standard, WCAG contrast, fluid ratios, and motion ceilings", () => {
    const nonShadcn = { ...validColorPreset(), standard: "minimal" };
    const colorRes = validateColorPreset(nonShadcn, { marketplace: true });
    expect(colorRes.valid).toBe(false);
    expect(colorRes.errors.some((e) => e.code === "MARKETPLACE_STANDARD_REQUIRED")).toBe(true);

    const slowMotion: MotionConfig = {
      ...validMotionPreset(),
      springs: {
        ...validMotionPreset().springs,
        smooth: { stiffness: 40, damping: 14, mass: 1 }, // perceptualMs > 300ms
      },
    };
    const motionRes = validateMotionPreset(slowMotion, { marketplace: true });
    expect(motionRes.valid).toBe(false);
    expect(motionRes.errors.some((e) => e.code === "MOTION_PERCEPTUAL_CEILING_EXCEEDED")).toBe(
      true,
    );

    expect(validateSurfacePreset({ radius: "0.5rem; } body { color: red" }).valid).toBe(false);
    expect(validateSurfacePreset({ radius: "" }).valid).toBe(false);
  });

  it("validateSystemComposition catches missing surface radiusSteps", () => {
    const res = validateSystemComposition({
      color: validColorPreset(),
      type: {
        ...validTypePreset(),
        typeset: {
          code: { blockRadius: "missing-radius" },
        },
      },
      motion: validMotionPreset(),
      surface: { radiusSteps: { sm: "-4px", lg: "0px", xl: "+4px" } },
    });

    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.code === "COMPOSITION_MISSING_RADIUS_STEP")).toBe(true);
  });

  it("validateSystemComposition warns on custom dark color modes missing legacy surface fallback selectors", () => {
    const res = validateSystemComposition({
      color: {
        ...validColorPreset(),
        modes: {
          light: { scheme: "light", default: true },
          midnight: { scheme: "dark" },
        },
      },
      type: validTypePreset(),
      motion: validMotionPreset(),
      surface: { elevation: { mode: "box" } },
    });

    expect(res.valid).toBe(true);
    expect(res.errors).toEqual([]);
    expect(
      res.warnings.some(
        (w) => w.code === "COMPOSITION_UNHANDLED_COLOR_MODE" && w.level === "warning",
      ),
    ).toBe(true);
  });

  it("validateSystemComposition catches missing color tokens required by typeset/surface", () => {
    const tokensWithoutBorder = { ...validColorPreset().tokens };
    delete tokensWithoutBorder["border"];
    delete tokensWithoutBorder["muted-foreground"];

    const res = validateSystemComposition({
      color: {
        ...validColorPreset(),
        standard: "none",
        tokens: tokensWithoutBorder,
      },
      type: {
        ...validTypePreset(),
        typeset: {},
      },
      motion: validMotionPreset(),
      surface: { scrollbar: true },
    });

    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.code === "COMPOSITION_MISSING_COLOR_TOKEN")).toBe(true);
  });

  it("validateSystemComposition catches conflicting baseScope and dangling non-base scopes", () => {
    const baseMismatch = validateSystemComposition({
      color: { ...validColorPreset(), baseScope: "app" },
      type: validTypePreset(),
      motion: { ...validMotionPreset(), baseScope: "workspace" },
      surface: {},
    });
    expect(baseMismatch.valid).toBe(false);
    expect(baseMismatch.errors.some((e) => e.code === "COMPOSITION_SCOPE_MISMATCH")).toBe(true);

    const scopeMismatch = validateSystemComposition({
      color: { ...validColorPreset(), scopes: { landing: {} } },
      type: validTypePreset(),
      motion: { ...validMotionPreset(), scopes: { marketing: {} } },
      surface: {},
    });
    expect(scopeMismatch.valid).toBe(false);
    expect(scopeMismatch.errors.some((e) => e.code === "COMPOSITION_SCOPE_MISMATCH")).toBe(true);
  });

  it("validates optional byolLicense metadata inside type.contract.json", () => {
    const compiled = compileType([
      {
        ...validTypePreset(),
        byolLicense: {
          family: "Suisse Intl",
          provider: "Swiss Typefaces",
          licenseRequired: true,
          notes: "Commercial license required per seat.",
        },
      },
    ]);
    const sidecar = JSON.parse(
      compiled.files["styles/type/type.contract.json"]!,
    ) as TypeContractSidecar;
    expect(sidecar.byolLicense).toEqual({
      family: "Suisse Intl",
      provider: "Swiss Typefaces",
      licenseRequired: true,
      notes: "Commercial license required per seat.",
    });

    const invalid = validateTypePreset({
      ...validTypePreset(),
      byolLicense: {
        family: "Suisse Intl",
        provider: "Swiss Typefaces",
        licenseRequired: false,
      },
    });
    expect(invalid.valid).toBe(false);
    expect(invalid.errors.some((e) => e.code === "INVALID_BYOL_LICENSE")).toBe(true);
  });
});
