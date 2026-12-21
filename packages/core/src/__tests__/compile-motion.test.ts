import { describe, expect, it } from "vitest";
import {
  compileMotion,
  DesignSystemError,
  type MotionConfig,
  type MotionContractSidecar,
} from "../index.js";

function buildSpecReferenceMotionConfig(): MotionConfig {
  return {
    preset: "apple-fluid",
    target: "react",
    baseScope: "app",
    exitRatio: 0.72,
    reducedDurationMs: 120,
    staggerStepMs: 35,
    staggerCap: 6,
    adapters: {
      tailwindV4: true,
      overlays: ["radix", "popover"],
      viewTransitions: false,
      waapi: false,
    },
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
    scopes: {
      app: {
        paths: ["src/app/(app)/**", "src/components/app/**"],
      },
      landing: {
        paths: ["src/app/(marketing)/**", "src/components/landing/**"],
        springs: {
          smooth: { stiffness: 220, damping: 28, mass: 1 },
        },
        exclusiveIntents: {
          hero: { durationMs: 380, curve: "out", distancePx: 14, mode: "css-ssr-keyframes" },
          reveal: { spring: "smooth", distancePx: 18, mode: "viewport-reveal" },
        },
      },
    },
  };
}

describe("compileMotion (Motion Engine v1.7)", () => {
  it("compiles docs/03 §4.1 reference config with pure W3C CSS, linear() springs, composable .motion-press, radix/popover adapters, pure-data TS, sidecar, and tailwind adapter", () => {
    const result = compileMotion([buildSpecReferenceMotionConfig()]);

    expect(result.diagnostics).toEqual([]);
    expect(Object.keys(result.files)).toEqual([
      "styles/motion/motion.contract.json",
      "styles/motion/motion.generated.css",
      "styles/motion/motion.generated.ts",
      "styles/motion/motion.tailwind.css",
    ]);

    const css = result.files["styles/motion/motion.generated.css"]!;
    const ts = result.files["styles/motion/motion.generated.ts"]!;
    const sidecar = JSON.parse(
      result.files["styles/motion/motion.contract.json"]!,
    ) as MotionContractSidecar;
    const twCss = result.files["styles/motion/motion.tailwind.css"]!;

    // Manifest <= 20 lines, pure W3C CSS core, zero Tailwind directives, zero brand strings
    const manifestEndIdx = css.indexOf("*/");
    expect(css.slice(0, manifestEndIdx + 2).split("\n").length).toBeLessThanOrEqual(20);
    expect(css).toContain("@layer motion.base, motion.safety;");
    expect(css).not.toMatch(/@theme/i);
    expect(css).not.toMatch(/@utility/i);
    expect(css).not.toMatch(/tailwindcss/i);
    expect(css).not.toMatch(/satisium/i);
    expect(ts).not.toMatch(/satisium/i);
    expect(twCss).not.toMatch(/satisium/i);

    // Zero-specificity :where(.motion-press) fallback + disabled-guarded .motion-press
    expect(css).toContain(":where(.motion-press) {");
    expect(css).toContain(
      '.motion-press:active:not(:disabled, [aria-disabled="true"], [data-disabled]) {',
    );

    // ODE linear() inside @supports + pre-computed perceptual exits (no runtime calc on settle duration)
    expect(css).toContain("@supports (transition-timing-function: linear(0, 1)) {");
    expect(css).toContain("--motion-surface-exit:");
    expect(css).toContain("--motion-overlay-enter:");
    expect(css).toContain("--motion-overlay-exit:");
    expect(css).toContain("--motion-drawer-exit:");

    // Opt-in radix & popover present; disabled base-ui, react-aria, viewTransitions omitted
    expect(css).toContain('[data-motion-adapter="surface"][data-state="open"]');
    expect(css).toContain('[popover][data-motion-adapter="surface"]:popover-open');
    expect(css).not.toContain("[data-starting-style]");
    expect(css).not.toContain("[data-entering]");
    expect(css).not.toContain("::view-transition-old(root)");

    // Landing SSR hero + nested foreign scope reset
    expect(css).toContain('[data-motion-scope="landing"] [data-motion-hero] {');
    expect(css).toContain(
      '[data-motion-scope="landing"] [data-motion-scope]:not([data-motion-scope="landing"]) [data-motion-hero] {',
    );

    // @layer motion.safety: zero !important, zero 0ms, collapses all timings to --motion-reduced-duration
    const safetyCss = css.slice(css.indexOf("@layer motion.safety {"));
    expect(safetyCss).toContain("@media (prefers-reduced-motion: reduce)");
    expect(safetyCss).toContain("--motion-surface-exit: var(--motion-reduced-duration);");
    expect(safetyCss).toContain("--motion-overlay-enter: var(--motion-reduced-duration);");
    expect(safetyCss).toContain("--motion-hero-duration: var(--motion-reduced-duration);");
    expect(safetyCss).not.toContain("!important");
    expect(safetyCss).not.toMatch(/\b0ms\b/);

    // Pure-data TS module: zero imports, safe style merge, viewport-reveal landing preset, staggerDelay
    expect(ts).not.toMatch(/^\s*import\s/m);
    expect(ts).toContain("style: { transformOrigin: dir.origin, ...options?.style }");
    expect(ts).toContain("export const motionLandingPresets = {");
    expect(ts).toContain('viewport: { once: true, amount: "some" as const }');
    expect(ts).toContain("export function staggerDelay(index: number, cap = 6): number");
    expect(ts).not.toContain("export const motionWaapi");

    // Sidecar contract JSON matches docs/03 §4.4
    expect(sidecar.contractVersion).toBe(1);
    expect(sidecar.socket).toBe("motion");
    expect(sidecar.specVersion).toBe("1.7");
    expect(sidecar.tailwindV4Enabled).toBe(true);
    expect(sidecar.scopes["app"]).toEqual({
      paths: ["src/app/(app)/**", "src/components/app/**"],
      exclusiveAttributes: [],
      exclusiveExports: [],
    });
    expect(sidecar.scopes["landing"]).toEqual({
      paths: ["src/app/(marketing)/**", "src/components/landing/**"],
      exclusiveAttributes: ["data-motion-hero"],
      exclusiveExports: ["motionLandingPresets"],
    });

    // Tailwind v4 adapter matches docs/03 §4.5
    expect(twCss).toContain("@utility motion-instant {");
    expect(twCss).toContain("@utility motion-micro {");
    expect(twCss).toContain("@utility motion-press {");
    expect(twCss).toContain("@utility motion-spring-snappy {");
    expect(twCss).toContain("@utility motion-spring-smooth {");
    expect(twCss).toContain("@utility motion-spring-drawer {");
  });

  it("supports opt-in base-ui, react-aria, viewTransitions, and waapi while omitting tailwind when disabled", () => {
    const base = buildSpecReferenceMotionConfig();
    const extended: MotionConfig = {
      ...base,
      adapters: {
        tailwindV4: false,
        overlays: ["base-ui", "react-aria"],
        viewTransitions: true,
        waapi: true,
      },
    };

    const result = compileMotion([extended]);
    const css = result.files["styles/motion/motion.generated.css"]!;
    const ts = result.files["styles/motion/motion.generated.ts"]!;

    expect(result.files["styles/motion/motion.tailwind.css"]).toBeUndefined();
    expect(css).toContain("[data-starting-style]");
    expect(css).toContain("[data-entering]");
    expect(css).toContain("::view-transition-old(root)");
    expect(ts).toContain("export const motionWaapi = {");
  });

  it("is byte-for-byte deterministic across repeated runs and scrambled key orders", () => {
    const cfgA = buildSpecReferenceMotionConfig();
    const cfgB: MotionConfig = {
      ...cfgA,
      springs: {
        drawer: cfgA.springs["drawer"]!,
        smooth: cfgA.springs["smooth"]!,
        snappy: cfgA.springs["snappy"]!,
      },
      intents: Object.fromEntries(Object.entries(cfgA.intents).reverse()),
    };

    expect(compileMotion([cfgA]).files).toEqual(compileMotion([cfgB]).files);
  });

  it("throws DesignSystemError on missing Tier 1 springs/curves/intents or invalid reducedDurationMs", () => {
    const base = buildSpecReferenceMotionConfig();

    expect(() => compileMotion([{ ...base, reducedDurationMs: 0 }])).toThrowError(
      DesignSystemError,
    );

    expect(() =>
      compileMotion([{ ...base, springs: { snappy: base.springs["snappy"]! } }]),
    ).toThrowError(DesignSystemError);

    expect(() => compileMotion([{ ...base, curves: { out: base.curves["out"]! } }])).toThrowError(
      DesignSystemError,
    );

    expect(() =>
      compileMotion([
        {
          ...base,
          intents: Object.fromEntries(Object.entries(base.intents).filter(([k]) => k !== "drawer")),
        },
      ]),
    ).toThrowError(DesignSystemError);
  });

  it("emits built-in panel intent, withReducedBlur(), and avoids -0 when surface.distancePx is 0", () => {
    const base = buildSpecReferenceMotionConfig();
    const res = compileMotion([
      {
        ...base,
        curves: {
          ...base.curves,
          sheet: [0.32, 0.72, 0, 1],
        },
        intents: {
          ...base.intents,
          surface: { spring: "snappy", scale: 0.96, distancePx: 0 },
        },
        panel: { flankMs: 360, collapseMs: 400, stageMs: 440, curve: "sheet" },
      },
    ]);

    const css = res.files["styles/motion/motion.generated.css"]!;
    const ts = res.files["styles/motion/motion.generated.ts"]!;

    expect(css).toContain("--motion-panel-flank: 360ms;");
    expect(css).toContain("--motion-panel-collapse: 400ms;");
    expect(css).toContain("--motion-panel-stage: 440ms;");
    expect(css).toContain("--motion-panel-ease: var(--motion-curve-sheet);");
    expect(ts).toContain("export const motionPanelTransitions = {");
    expect(ts).toContain('flank: { duration: 0.36, ease: motionCurves["sheet"] }');
    expect(ts).toContain("export function withReducedBlur<");
    expect(ts).not.toContain("-0,");
    expect(ts).toContain('bottom: { x: 0, y: 0, origin: "top center" },');
    expect(ts).toContain('right: { x: 0, y: 0, origin: "left center" },');
  });
});
