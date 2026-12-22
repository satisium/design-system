import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  checkSourceFile,
  ContractVersionMismatchError,
  DEFAULT_CHECKER_IGNORE_PATHS,
  loadWorkspaceContracts,
  type WorkspaceContracts,
} from "../index.js";

function buildFullSidecarContracts(overrides?: Partial<WorkspaceContracts>): WorkspaceContracts {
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
        allowBlackWhiteScrims: true,
        scopes: {
          app: {
            paths: ["src/app/(app)/**", "src/components/app/**"],
            exclusiveTokens: ["rail-bg"],
          },
          landing: {
            paths: ["src/app/(marketing)/**", "src/components/landing/**"],
            exclusiveTokens: ["hero-glow"],
          },
        },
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
        sharedRoles: ["title-sm", "body-sm", "body-xs", "mono-sm", "label", "caption", "eyebrow"],
        scopes: {
          app: { paths: ["src/app/(app)/**", "src/components/app/**"], exclusiveRoles: ["kpi"] },
          landing: {
            paths: ["src/app/(marketing)/**", "src/components/landing/**"],
            exclusiveRoles: ["heroDisplay"],
          },
        },
        ignorePaths: [],
      },
    },
    motion: {
      contractPath: "src/styles/motion/motion.contract.json",
      tailwindCssPresent: true,
      contract: {
        contractVersion: 1,
        socket: "motion",
        specVersion: "1.6",
        tailwindV4Enabled: true,
        scopes: {
          app: {
            paths: ["src/app/(app)/**", "src/components/app/**"],
            exclusiveAttributes: [],
            exclusiveExports: [],
          },
          landing: {
            paths: ["src/app/(marketing)/**", "src/components/landing/**"],
            exclusiveAttributes: ["data-motion-hero"],
            exclusiveExports: ["motionLandingPresets"],
          },
        },
        ignorePaths: [],
      },
    },
    ...overrides,
  };
}

describe("packages/checker rule engines & dual-path sidecar loader", () => {
  it("catches color, typography, motion, surface, and cross-scope violations in sidecar mode while permitting valid tokens and scrims", () => {
    const contracts = buildFullSidecarContracts();

    const cleanApp = `
      export function GoodCard() {
        return (
          <div className="bg-card text-muted-foreground border-border bg-black/50 text-center text-balance truncate line-clamp-2 motion-micro motion-press">
            <h2 data-type-role="eyebrow">Revenue</h2>
            <p data-type-role="kpi">$42,000</p>
          </div>
        );
      }
    `;
    expect(checkSourceFile("src/components/app/GoodCard.tsx", cleanApp, contracts)).toEqual([]);

    const badApp = [
      'import { motionLandingPresets } from "@/styles/motion/motion.generated";',
      "export function BadCard() {",
      '  const s = { type: "spring", stiffness: 350, damping: 25 };',
      "  return (",
      '    <section data-motion-hero data-type-role="heroDisplay" className="bg-zinc-900 bg-white dark:bg-card bg-hero-glow text-sm leading-tight tracking-tight font-mono transition-all duration-200 ease-out p-[13px] rounded-[9px] shadow-[0_4px_12px_rgba(0,0,0,0.2)]">',
      '      <span style={{ color: "#ff0000", fontSize: "15px" }}>{String(motionLandingPresets.reveal.viewport.once)}</span>',
      "    </section>",
      "  );",
      "}",
    ].join("\n");

    const violations = checkSourceFile("src/app/(app)/dashboard/BadCard.tsx", badApp, contracts, {
      profile: "taste",
    });
    const rules = new Set(violations.map((v) => v.rule));

    expect(rules.has("color/unregistered-palette")).toBe(true);
    const unregisteredPalette = violations.find((v) => v.rule === "color/unregistered-palette");
    expect(unregisteredPalette?.severity).toBe("warning");
    expect(unregisteredPalette?.profile).toBe("correctness");
    expect(rules.has("color/bare-black-white")).toBe(true);
    expect(rules.has("color/manual-dark-override")).toBe(true);
    expect(rules.has("color/cross-scope-token")).toBe(true);
    expect(rules.has("color/raw-inline-style")).toBe(true);

    expect(rules.has("type/tailwind-size-utility")).toBe(true);
    expect(rules.has("type/tailwind-leading-utility")).toBe(true);
    expect(rules.has("type/tailwind-tracking-utility")).toBe(true);
    expect(rules.has("type/tailwind-font-override")).toBe(true);
    expect(rules.has("type/cross-scope-role")).toBe(true);
    expect(rules.has("type/raw-inline-style")).toBe(true);

    expect(rules.has("motion/transition-all")).toBe(true);
    expect(rules.has("motion/raw-duration-utility")).toBe(true);
    expect(rules.has("motion/raw-ease-utility")).toBe(true);
    expect(rules.has("motion/arbitrary-spacing-bracket")).toBe(true);
    expect(rules.has("motion/inline-magic-spring")).toBe(true);
    expect(rules.has("motion/cross-scope-attribute")).toBe(true);
    expect(rules.has("motion/cross-scope-export")).toBe(true);

    expect(rules.has("surface/arbitrary-bracket")).toBe(true);
  });

  it("gates surface bracket checks strictly on surface.css presence and respects auditable escape hatches & ignorePaths", () => {
    const noSurface = buildFullSidecarContracts({ surfaceCssPresent: false });
    const withRounded = `<div className="rounded-[12px] shadow-[0_2px_4px_black]" />`;
    expect(checkSourceFile("src/components/Box.tsx", withRounded, noSurface)).toEqual([]);

    const contracts = buildFullSidecarContracts();
    const escaped = [
      "// color-engine-ignore: third-party Stripe brand badge",
      '<div className="bg-[#635BFF]" />',
      "// type-engine-ignore: decorative 404 watermark",
      '<span className="text-[120px] leading-none">404</span>',
      "// motion-engine-ignore: direct pointer drag physics",
      'const spring = { type: "spring", stiffness: 180, damping: 18 };',
    ].join("\n");
    expect(checkSourceFile("src/components/Escaped.tsx", escaped, contracts)).toEqual([]);

    // Built-in ignorePaths skip emails/, opengraph-image.*, tests, typeset.css, and generated files
    const dirtyCss = `.x { color: #ff0000; font-size: 20px; transition: all 200ms; }`;
    expect(checkSourceFile("src/emails/welcome.css", dirtyCss, contracts)).toEqual([]);
    expect(
      checkSourceFile(
        "src/app/opengraph-image.tsx",
        `<div style={{ color: "#fff" }} />`,
        contracts,
      ),
    ).toEqual([]);
    expect(checkSourceFile("src/styles/typeset.css", dirtyCss, contracts)).toEqual([]);
  });

  it("enforces @layer order, layout keyframes, and nuclear 0.001ms !important bans in CSS", () => {
    const contracts = buildFullSidecarContracts();
    const badCss = [
      "@layer theme, base, color.safety, type.role, type.base, motion.safety, components, utilities;",
      "@keyframes bad { from { width: 0px; } to { width: 100px; } }",
      "@media (prefers-reduced-motion: reduce) { * { transition-duration: 0.001ms !important; } }",
    ].join("\n");

    const rules = new Set(
      checkSourceFile("src/styles/globals.css", badCss, contracts).map((v) => v.rule),
    );
    expect(rules.has("color/layer-order")).toBe(true);
    expect(rules.has("type/layer-order")).toBe(true);
    expect(rules.has("motion/layer-order")).toBe(true);
    expect(rules.has("motion/layout-animation")).toBe(true);
    expect(rules.has("motion/nuclear-reduced-motion")).toBe(true);
  });

  it("activates standalone shadcn guard mode when no sidecars exist without banning standard text-sm/leading-none", () => {
    const guardContracts: WorkspaceContracts = {
      mode: "guard",
      surfaceCssPresent: false,
      ignorePaths: DEFAULT_CHECKER_IGNORE_PATHS,
    };

    const standardShadcn = `<button className="bg-primary text-primary-foreground text-sm leading-none tracking-tight duration-150">Save</button>`;
    expect(checkSourceFile("src/components/Button.tsx", standardShadcn, guardContracts)).toEqual(
      [],
    );

    const driftingShadcn = `<button className="bg-zinc-900 dark:bg-card text-[15px] p-[11px] rounded-[7px] transition-all duration-[180ms]">Save</button>`;
    const rules = new Set(
      checkSourceFile("src/components/Button.tsx", driftingShadcn, guardContracts).map(
        (v) => v.rule,
      ),
    );
    expect(rules.has("guard/unregistered-palette")).toBe(true);
    expect(rules.has("guard/manual-dark-override")).toBe(true);
    expect(rules.has("guard/arbitrary-type-bracket")).toBe(true);
    expect(rules.has("guard/arbitrary-spacing-bracket")).toBe(true);
    expect(rules.has("guard/arbitrary-surface-bracket")).toBe(true);
    expect(rules.has("guard/transition-all")).toBe(true);
    expect(rules.has("guard/arbitrary-timing-bracket")).toBe(true);
  });

  it("discovers sidecars in both styles/ and src/styles/ and throws exitCode 2 on contractVersion > 1", () => {
    const dir = mkdtempSync(join(tmpdir(), "satisium-checker-test-"));
    try {
      // Empty repo -> standalone guard mode
      expect(loadWorkspaceContracts(dir).mode).toBe("guard");

      // Root styles/ discovery + surface.css detection + tailwind CSS gate
      mkdirSync(join(dir, "styles", "color"), { recursive: true });
      writeFileSync(join(dir, "styles", "surface.css"), "@layer surface {}");
      writeFileSync(join(dir, "styles", "color", "color.tailwind.css"), "@theme inline {}");
      writeFileSync(
        join(dir, "styles", "color", "color.contract.json"),
        JSON.stringify({
          contractVersion: 1,
          socket: "color",
          specVersion: "1.6",
          standard: "shadcn",
          modes: ["light", "dark"],
          invertEnabled: true,
          tailwindV4Enabled: true,
          allowBlackWhiteScrims: true,
          scopes: {},
          ignorePaths: [],
        }),
      );

      const loaded = loadWorkspaceContracts(dir);
      expect(loaded.mode).toBe("sidecar");
      expect(loaded.surfaceCssPresent).toBe(true);
      expect(loaded.color?.tailwindCssPresent).toBe(true);
      expect(loaded.color?.contractPath).toBe("styles/color/color.contract.json");

      // Higher contractVersion -> ContractVersionMismatchError with exitCode 2
      writeFileSync(
        join(dir, "styles", "color", "color.contract.json"),
        JSON.stringify({ contractVersion: 2, socket: "color" }),
      );
      try {
        loadWorkspaceContracts(dir);
        expect.fail("Expected ContractVersionMismatchError");
      } catch (err) {
        expect(err).toBeInstanceOf(ContractVersionMismatchError);
        expect((err as ContractVersionMismatchError).exitCode).toBe(2);
        expect((err as Error).message).toContain("npx shadcn@latest add @satisium/guard");
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
