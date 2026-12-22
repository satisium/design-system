import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildStandaloneChecker,
  checkSourceFile,
  DEFAULT_CHECKER_IGNORE_PATHS,
  runChecker,
  type WorkspaceContracts,
} from "../index.js";

function buildGrammarContracts(): WorkspaceContracts {
  return {
    mode: "sidecar",
    surfaceCssPresent: true,
    ignorePaths: DEFAULT_CHECKER_IGNORE_PATHS,
    color: {
      contractPath: "src/styles/color/color.contract.json",
      tailwindCssPresent: true,
      contract: {
        contractVersion: 1,
        socket: "color",
        specVersion: "1.6",
        standard: "shadcn",
        modes: ["light", "dark"],
        invertEnabled: true,
        tailwindV4Enabled: true,
        allowBlackWhiteScrims: false,
        scopes: {},
        ignorePaths: [],
      },
    },
    type: {
      contractPath: "src/styles/type/type.contract.json",
      tailwindCssPresent: true,
      contract: {
        contractVersion: 1,
        socket: "type",
        specVersion: "1.9",
        quarantine: [".typeset"],
        tailwindV4Enabled: true,
        sharedRoles: ["title-sm", "body-xs", "caption", "eyebrow"],
        scopes: {},
        ignorePaths: [],
      },
    },
    motion: {
      contractPath: "src/styles/motion/motion.contract.json",
      tailwindCssPresent: true,
      contract: {
        contractVersion: 1,
        socket: "motion",
        specVersion: "1.7",
        tailwindV4Enabled: true,
        scopes: {},
        ignorePaths: [],
      },
    },
    surface: {
      contractPath: "src/styles/surface/surface.contract.json",
      tailwindCssPresent: true,
      contract: {
        contractVersion: 1,
        socket: "surface",
        specVersion: "2.0",
        radius: "0.625rem",
        layers: { base: 0, sticky: 20, popover: 50 },
        ignorePaths: [],
      },
    },
  };
}

describe("Phase 1 UI grammar rules", () => {
  it("catches all 8 UI grammar anti-patterns with self-teaching SKILL.md references", () => {
    const contracts = buildGrammarContracts();

    const dirtyShowroom = [
      'import { MotionConfig } from "motion/react";',
      "export function DirtyShowroom() {",
      "  return (",
      '    <MotionConfig reducedMotion="never">',
      '      <header className="sticky top-0 z-30 h-[82vh] max-w-[calc(100vw-2rem)]">',
      '        <Button onClick={() => {}} className="rounded-full bg-foreground text-background">HUD</Button>',
      '        <Badge className="rounded-full">Beta</Badge>',
      '        <Link href="/pricing" className="inline-flex h-10 rounded-full px-6 bg-foreground text-background">Go</Link>',
      '        <Link href="/docs" className="bg-background hover:bg-card font-semibold hover:text-brand">Docs</Link>',
      '        <select className="rounded-xl bg-muted"><option>A</option></select>',
      "      </header>",
      "    </MotionConfig>",
      "  );",
      "}",
    ].join("\n");

    const correctnessViolations = checkSourceFile(
      "src/components/workbench/DirtyShowroom.tsx",
      dirtyShowroom,
      contracts,
    );
    const correctnessRules = new Set(correctnessViolations.map((v) => v.rule));
    expect(correctnessRules.has("surface/no-raw-select")).toBe(true);
    expect(correctnessRules.has("surface/no-raw-z-index")).toBe(true);
    expect(correctnessRules.has("motion/require-motion-config")).toBe(true);
    expect(correctnessRules.has("surface/no-pill-on-ui-primitives")).toBe(false);
    expect(correctnessRules.has("surface/no-arbitrary-layout-brackets")).toBe(false);
    expect(correctnessRules.has("color/no-brand-on-generic-ui")).toBe(false);
    expect(correctnessRules.has("color/no-foreground-cta-swap")).toBe(false);
    expect(correctnessRules.has("color/no-equal-luminance-nest")).toBe(false);

    const violations = checkSourceFile(
      "src/components/workbench/DirtyShowroom.tsx",
      dirtyShowroom,
      contracts,
      { profile: "taste" },
    );
    const rules = new Set(violations.map((v) => v.rule));

    expect(rules.has("surface/no-raw-select")).toBe(true);
    expect(rules.has("surface/no-pill-on-ui-primitives")).toBe(true);
    expect(rules.has("surface/no-raw-z-index")).toBe(true);
    expect(rules.has("surface/no-arbitrary-layout-brackets")).toBe(true);
    expect(rules.has("color/no-brand-on-generic-ui")).toBe(true);
    expect(rules.has("color/no-foreground-cta-swap")).toBe(true);
    expect(rules.has("color/no-equal-luminance-nest")).toBe(true);
    expect(rules.has("motion/require-motion-config")).toBe(true);

    for (const v of violations) {
      expect(v.message).toMatch(/\.agents\/(rules\/design\.md|skills\/.+\/SKILL\.md)/);
    }
  });

  it("exempts ui primitives, modules showcase geometry, brand-mark files, status dots, and engine-ignore comments", () => {
    const contracts = buildGrammarContracts();

    // Base UI wrapper internals under src/components/ui/
    const primitiveDialog = `
      export function DialogContent() {
        return <div className="fixed z-50 max-w-[calc(100%-2rem)] bg-foreground text-background"><select /></div>;
      }
    `;
    expect(checkSourceFile("src/components/ui/dialog.tsx", primitiveDialog, contracts)).toEqual([]);

    // Brand mark file using brand tokens
    const brandSlab = `
      export function BrandSlab() {
        return <div className="bg-brand text-brand-foreground">SATISIUM</div>;
      }
    `;
    expect(
      checkSourceFile("src/registry/satisium/brand-slab/brand-slab.tsx", brandSlab, contracts),
    ).toEqual([]);

    // Showcase module geometry + inverted showcase CTA + status dots + ternaries
    const showcaseBlock = `
      export function ShowcaseHero() {
        const isActive = true;
        return (
          <section className="relative z-10 min-h-[360px] lg:w-[62%]">
            <span className="size-2 rounded-full bg-primary" />
            <Link href="/profile" className="size-8 rounded-full" />
            <div className={isActive ? "bg-background" : "bg-card"} />
            <button className="bg-foreground text-background">Invert CTA</button>
          </section>
        );
      }
    `;
    expect(
      checkSourceFile(
        "modules/marketing-blocks/components/home/Hero.tsx",
        showcaseBlock,
        contracts,
      ),
    ).toEqual([]);

    // Escape hatches suppress each rule cleanly
    const ignored = [
      "export function Ignored() {",
      "  return (",
      "    <>",
      "      {/* surface-engine-ignore: native mobile date picker fallback */}",
      '      <select className="rounded-xl" />',
      "      {/* surface-engine-ignore: custom portal overlay stack */}",
      '      <div className="z-50 h-[82vh]" />',
      "      {/* color-engine-ignore: intentional brand highlight */}",
      '      <span className="hover:text-brand">Brand</span>',
      "    </>",
      "  );",
      "}",
    ].join("\n");
    expect(checkSourceFile("src/components/Ignored.tsx", ignored, contracts)).toEqual([]);
  });

  it("checks workspace <MotionConfig reducedMotion='user'> when package.json declares motion and passes once added", async () => {
    const dir = mkdtempSync(join(tmpdir(), "satisium-motion-config-"));
    try {
      mkdirSync(join(dir, "src", "styles", "color"), { recursive: true });
      mkdirSync(join(dir, "src", "styles", "type"), { recursive: true });
      mkdirSync(join(dir, "src", "styles", "motion"), { recursive: true });
      mkdirSync(join(dir, "src", "styles", "surface"), { recursive: true });
      mkdirSync(join(dir, "src", "app"), { recursive: true });
      mkdirSync(join(dir, "src", "components"), { recursive: true });

      writeFileSync(
        join(dir, "package.json"),
        JSON.stringify({ name: "app", dependencies: { motion: "^12.0.0" } }),
      );
      writeFileSync(
        join(dir, "src", "styles", "motion", "motion.contract.json"),
        JSON.stringify({
          contractVersion: 1,
          socket: "motion",
          specVersion: "1.7",
          tailwindV4Enabled: true,
          scopes: {},
          ignorePaths: [],
        }),
      );
      writeFileSync(
        join(dir, "src", "app", "layout.tsx"),
        `export default function RootLayout({ children }: { children: React.ReactNode }) { return <html><body>{children}</body></html>; }\n`,
      );

      const missing = runChecker({ cwd: dir });
      expect(missing.exitCode).toBe(2);
      expect(missing.violations.map((v) => v.rule)).toContain("motion/require-motion-config");

      // Add a provider with <MotionConfig reducedMotion="user">
      writeFileSync(
        join(dir, "src", "components", "providers.tsx"),
        [
          'import { MotionConfig } from "motion/react";',
          "export function Providers({ children }: { children: React.ReactNode }) {",
          '  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;',
          "}",
        ].join("\n"),
      );

      const clean = runChecker({ cwd: dir });
      expect(clean.exitCode).toBe(0);
      expect(clean.violations).toEqual([]);

      // Also verify standalone bundler compiles cleanly with new rules
      const bundle = await buildStandaloneChecker();
      expect(bundle).toContain("surface/no-raw-select");
      expect(bundle).toContain("motion/require-motion-config");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
