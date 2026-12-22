import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test } from "@playwright/test";

interface RegistryItemFile {
  readonly path: string;
  readonly content: string;
}

interface RegistryItemPayload {
  readonly files: readonly RegistryItemFile[];
}

const LAYER_DECLARATION =
  "@layer theme, base, surface, color.base, type.base, type.role, motion.base, components, color.safety, type.safety, motion.safety, utilities;";

function loadPresetNeutralCss(): {
  readonly surface: string;
  readonly color: string;
  readonly type: string;
  readonly motion: string;
} {
  const jsonPath = resolve("packages/registry/dist/ds/preset-neutral.json");
  if (!existsSync(jsonPath)) {
    throw new Error(
      `Missing ${jsonPath}. Run "pnpm registry:build" before executing "pnpm test:browser".`,
    );
  }
  const payload = JSON.parse(readFileSync(jsonPath, "utf8")) as RegistryItemPayload;
  const byPath = new Map(payload.files.map((f) => [f.path, f.content]));

  const surface = byPath.get("styles/surface/surface.generated.css");
  const color = byPath.get("styles/color/color.generated.css");
  const type = byPath.get("styles/type/type.generated.css");
  const motion = byPath.get("styles/motion/motion.generated.css");

  if (!surface || !color || !type || !motion) {
    throw new Error("preset-neutral.json is missing one or more compiled CSS files.");
  }
  return { surface, color, type, motion };
}

function loadPresetEditorialTypeCss(): string {
  const jsonPath = resolve("packages/registry/dist/ds/preset-editorial.json");
  if (!existsSync(jsonPath)) {
    throw new Error(
      `Missing ${jsonPath}. Run "pnpm registry:build" before executing "pnpm test:browser".`,
    );
  }
  const payload = JSON.parse(readFileSync(jsonPath, "utf8")) as RegistryItemPayload;
  const byPath = new Map(payload.files.map((f) => [f.path, f.content]));
  const type = byPath.get("styles/type/type.generated.css");
  if (!type) {
    throw new Error("preset-editorial.json is missing styles/type/type.generated.css.");
  }
  return type;
}

const css = loadPresetNeutralCss();
const editorialTypeCss = loadPresetEditorialTypeCss();

test.describe("Layer 2 — Cross-Browser Computed-Style Cascade (Chromium, Firefox, WebKit)", () => {
  test("verifies nested invert, color-scheme, surface rim polarity, and scopeMode selectors parity", async ({
    page,
  }) => {
    const html = `<!doctype html>
<html lang="en" class="dark">
  <head>
    <meta charset="utf-8" />
    <style>
      ${LAYER_DECLARATION}
      ${css.surface}
      ${css.color}
      .probe {
        background-color: var(--background);
        color: var(--foreground);
        box-shadow: var(--surface-shadow-sm);
      }
      .glow-probe {
        background-color: var(--hero-glow);
      }
    </style>
  </head>
  <body>
    <div id="dark-root" class="probe">dark root</div>
    <div id="dark-landing-glow" data-color-scope="landing" class="glow-probe">dark landing glow</div>

    <section id="light-subtree" data-color-mode="light" class="probe">
      <div id="nested-landing" data-color-scope="landing" class="probe">
        <div id="nested-landing-glow" class="glow-probe">light landing glow</div>
      </div>
      <div id="nested-invert" data-color-mode="invert" class="probe">inverted back to dark</div>
    </section>

    <section id="sepia-subtree" data-color-mode="sepia" class="probe">
      <div id="sepia-invert" data-color-mode="invert" class="probe">sepia inverted to dim</div>
    </section>
  </body>
</html>`;

    await page.setContent(html);

    const metrics = await page.evaluate(() => {
      const read = (id: string) => {
        const el = document.getElementById(id)!;
        const st = getComputedStyle(el);
        return {
          colorScheme: st.colorScheme,
          backgroundColor: st.backgroundColor,
          color: st.color,
          boxShadow: st.boxShadow,
        };
      };
      return {
        darkRoot: read("dark-root"),
        darkLandingGlow: read("dark-landing-glow"),
        lightSubtree: read("light-subtree"),
        nestedLanding: read("nested-landing"),
        nestedLandingGlow: read("nested-landing-glow"),
        nestedInvert: read("nested-invert"),
        sepiaSubtree: read("sepia-subtree"),
        sepiaInvert: read("sepia-invert"),
      };
    });

    // Root dark vs nested light subtree
    expect(metrics.darkRoot.colorScheme).toBe("dark");
    expect(metrics.lightSubtree.colorScheme).toBe("light");
    expect(metrics.lightSubtree.backgroundColor).not.toBe(metrics.darkRoot.backgroundColor);

    // Explicit scopeMode: "selectors" assertion 1:
    // <html class="dark"><section data-color-mode="light"><div data-color-scope="landing">
    expect(metrics.nestedLanding.colorScheme).toBe("light");
    expect(metrics.nestedLanding.backgroundColor).toBe(metrics.lightSubtree.backgroundColor);
    expect(metrics.nestedLandingGlow.backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
    expect(metrics.nestedLandingGlow.backgroundColor).not.toBe(
      metrics.darkLandingGlow.backgroundColor,
    );

    // Explicit scopeMode: "selectors" assertion 2:
    // <html class="dark"><section data-color-mode="light"><div data-color-mode="invert">
    expect(metrics.nestedInvert.colorScheme).toBe("dark");
    expect(metrics.nestedInvert.backgroundColor).toBe(metrics.darkRoot.backgroundColor);
    expect(metrics.nestedInvert.color).toBe(metrics.darkRoot.color);

    // Surface rim polarity parity via color-scheme + light-dark()
    expect(metrics.lightSubtree.boxShadow).not.toBe(metrics.darkRoot.boxShadow);
    expect(metrics.nestedInvert.boxShadow).toBe(metrics.darkRoot.boxShadow);

    // Multi-mode sepia -> invert (dim) scheme flip
    expect(metrics.sepiaSubtree.colorScheme).toBe("light");
    expect(metrics.sepiaInvert.colorScheme).toBe("dark");
    expect(metrics.sepiaInvert.backgroundColor).not.toBe(metrics.sepiaSubtree.backgroundColor);
  });

  test("verifies .typeset quarantine, data-type-resume boundary, lang='ja' unitless safety, and line-clamp safety", async ({
    page,
  }) => {
    const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <style>
      ${LAYER_DECLARATION}
      ${css.type}
      @layer base {
        .typeset h1 {
          font-size: 42px;
          font-weight: 400;
        }
      }
      @layer components {
        .line-clamp-2 {
          overflow: hidden;
          display: -webkit-box;
          -webkit-box-orient: vertical;
          -webkit-line-clamp: 2;
        }
      }
    </style>
  </head>
  <body>
    <h1 id="ui-h1">UI Heading</h1>
    <span id="en-eyebrow" data-type-role="eyebrow">Eyebrow</span>

    <article class="typeset">
      <h1 id="prose-h1">Prose Heading</h1>
      <div data-type-resume>
        <h1 id="resumed-h1">Resumed UI Heading</h1>
      </div>
    </article>

    <h1 id="ja-h1" lang="ja">日本語の見出し</h1>
    <span id="ja-eyebrow" data-type-role="eyebrow" lang="ja">日本語ラベル</span>

    <span id="plain-label" data-type-role="label">Trimmed Label</span>
    <span id="clamped-label" data-type-role="label" class="line-clamp-2">Clamped Label Line One Line Two Line Three</span>
  </body>
</html>`;

    await page.setContent(html);

    const res = await page.evaluate(() => {
      const read = (id: string) => {
        const el = document.getElementById(id)!;
        const st = getComputedStyle(el);
        const fontSizePx = Number.parseFloat(st.fontSize);
        const lineHeightPx = Number.parseFloat(st.lineHeight);
        return {
          fontSizePx,
          lineHeightPx,
          lineHeightRatio: lineHeightPx / fontSizePx,
          fontWeight: st.fontWeight,
          textTransform: st.textTransform,
          textBoxTrim: st.getPropertyValue("text-box-trim").trim(),
        };
      };
      return {
        supportsTextBoxTrim: CSS.supports("text-box-trim", "trim-both"),
        uiH1: read("ui-h1"),
        proseH1: read("prose-h1"),
        resumedH1: read("resumed-h1"),
        enEyebrow: read("en-eyebrow"),
        jaH1: read("ja-h1"),
        jaEyebrow: read("ja-eyebrow"),
        plainLabel: read("plain-label"),
        clampedLabel: read("clamped-label"),
      };
    });

    // .typeset quarantine protects prose h1 while UI h1 & resumed h1 receive UI styling
    expect(res.uiH1.fontWeight).toBe("600");
    expect(res.proseH1.fontSizePx).toBe(42);
    expect(res.proseH1.fontWeight).toBe("400");
    expect(res.resumedH1.fontWeight).toBe("600");
    expect(res.resumedH1.fontSizePx).not.toBe(42);

    // neutral eyebrow is normal-case by design; lang="ja" enforces higher unitless leading floor (>= 1.5 vs 1.12 on Latin h1)
    expect(res.jaH1.lineHeightRatio).toBeGreaterThanOrEqual(1.48);
    expect(res.jaH1.lineHeightRatio).toBeGreaterThan(res.uiH1.lineHeightRatio + 0.25);
    expect(res.enEyebrow.textTransform).toBe("none");
    expect(res.jaEyebrow.textTransform).toBe("none");

    // line-clamp safety disables text-box-trim whenever the engine supports text-box-trim
    if (res.supportsTextBoxTrim) {
      expect(res.plainLabel.textBoxTrim).toBe("trim-both");
      expect(res.clampedLabel.textBoxTrim).toBe("none");
    }

    // editorial retains uppercase eyebrow so verify lang="ja" suppresses uppercase transform
    await page.setContent(`<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <style>
      ${LAYER_DECLARATION}
      ${editorialTypeCss}
    </style>
  </head>
  <body>
    <span id="ed-en-eyebrow" data-type-role="eyebrow">Eyebrow</span>
    <span id="ed-ja-eyebrow" data-type-role="eyebrow" lang="ja">日本語ラベル</span>
  </body>
</html>`);
    const editorialTransforms = await page.evaluate(() => ({
      en: getComputedStyle(document.getElementById("ed-en-eyebrow")!).textTransform,
      ja: getComputedStyle(document.getElementById("ed-ja-eyebrow")!).textTransform,
    }));
    expect(editorialTransforms.en).toBe("uppercase");
    expect(editorialTransforms.ja).toBe("none");
  });

  test("verifies standalone motion.generated.css (no Tailwind), composable .motion-press, overlay adapter, and 120ms reduced-motion unmount safety", async ({
    page,
  }) => {
    const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <style>
      ${LAYER_DECLARATION}
      ${css.motion}
    </style>
  </head>
  <body>
    <button id="micro-only" class="motion-micro">Micro</button>
    <button id="press-only" class="motion-press">Press</button>
    <button id="composed" class="motion-micro motion-press">Composed</button>
    <div id="surface-open" data-motion-adapter="surface" data-side="bottom" data-state="open">Surface</div>
    <div id="surface-closing" data-motion-adapter="surface" data-side="bottom">Closing Target</div>
  </body>
</html>`;

    await page.setContent(html);

    const normal = await page.evaluate(() => {
      const micro = getComputedStyle(document.getElementById("micro-only")!);
      const press = getComputedStyle(document.getElementById("press-only")!);
      const composed = getComputedStyle(document.getElementById("composed")!);
      const surface = getComputedStyle(document.getElementById("surface-open")!);
      return {
        microDuration: micro.transitionDuration,
        microProperty: micro.transitionProperty,
        pressDuration: press.transitionDuration,
        composedDuration: composed.transitionDuration,
        surfaceAnimName: surface.animationName,
        surfaceTransformOrigin: surface.transformOrigin,
      };
    });

    // Self-contained .motion-micro & .motion-press without motion.tailwind.css
    expect(normal.microDuration).toBe("0.135s");
    expect(normal.microProperty).not.toBe("all");
    expect(normal.pressDuration).toBe("0.097s");
    // Composable :where(.motion-press) never overrides .motion-micro duration
    expect(normal.composedDuration).toBe("0.135s");
    // Overlay adapter
    expect(normal.surfaceAnimName).toBe("motion-surface-in");
    expect(normal.surfaceTransformOrigin.endsWith(" 0px")).toBe(true);

    // Emulate prefers-reduced-motion: reduce -> 120ms duration (never 0s / 0.001ms) & real animationend fires
    await page.emulateMedia({ reducedMotion: "reduce" });

    const reduced = await page.evaluate(async () => {
      const rootStyle = getComputedStyle(document.documentElement);
      const microStyle = getComputedStyle(document.getElementById("micro-only")!);
      const target = document.getElementById("surface-closing")!;

      const animationEnded = await new Promise<string>((resolveEnd) => {
        const timer = setTimeout(() => resolveEnd("timeout"), 1500);
        target.addEventListener(
          "animationend",
          (ev) => {
            clearTimeout(timer);
            resolveEnd(ev.animationName);
          },
          { once: true },
        );
        target.setAttribute("data-state", "closed");
      });

      const closingStyle = getComputedStyle(target);
      return {
        pressScale: rootStyle.getPropertyValue("--motion-press-scale").trim(),
        microDuration: microStyle.transitionDuration,
        closingDuration: closingStyle.animationDuration,
        animationEnded,
      };
    });

    expect(reduced.pressScale).toBe("1");
    expect(reduced.microDuration).toBe("0.12s");
    expect(reduced.closingDuration).toBe("0.12s");
    expect(reduced.animationEnded).toBe("motion-surface-out");
  });
});
