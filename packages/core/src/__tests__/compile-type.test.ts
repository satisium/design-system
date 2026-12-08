import { brotliCompressSync, brotliDecompressSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import {
  compileType,
  DesignSystemError,
  type TypeConfig,
  type TypeContractSidecar,
  type TypePreloadEntry,
} from "../index.js";

function buildSyntheticWoff2(opts: {
  unitsPerEm: number;
  ascender: number;
  descender: number;
  lineGap: number;
  xAvgCharWidth: number;
}): Uint8Array {
  const head = new Uint8Array(54);
  new DataView(head.buffer).setUint16(18, opts.unitsPerEm, false);

  const hhea = new Uint8Array(36);
  const hheaView = new DataView(hhea.buffer);
  hheaView.setInt16(4, opts.ascender, false);
  hheaView.setInt16(6, opts.descender, false);
  hheaView.setInt16(8, opts.lineGap, false);

  const os2 = new Uint8Array(78);
  const os2View = new DataView(os2.buffer);
  os2View.setUint16(0, 4, false);
  os2View.setInt16(2, opts.xAvgCharWidth, false);

  const tables = [
    { tagIndex: 1, data: head },
    { tagIndex: 2, data: hhea },
    { tagIndex: 6, data: os2 },
  ];
  const rawLen = tables.reduce((s, t) => s + t.data.length, 0);
  const raw = new Uint8Array(rawLen);
  let pos = 0;
  for (const t of tables) {
    raw.set(t.data, pos);
    pos += t.data.length;
  }

  const compressed = new Uint8Array(brotliCompressSync(raw));
  const dir: number[] = [];
  for (const t of tables) {
    dir.push(t.tagIndex);
    dir.push(t.data.length);
  }

  const totalLen = 48 + dir.length + compressed.length;
  const out = new Uint8Array(totalLen);
  const view = new DataView(out.buffer);
  view.setUint32(0, 0x774f4632, false);
  view.setUint32(4, 0x00010000, false);
  view.setUint32(8, totalLen, false);
  view.setUint16(12, tables.length, false);
  view.setUint32(20, compressed.length, false);
  out.set(dir, 48);
  out.set(compressed, 48 + dir.length);
  return out;
}

function buildSpecReferenceTypeConfig(): TypeConfig {
  return {
    preset: "neo-grotesk",
    target: "react",
    scopeMode: "selectors",
    baseScope: "app",
    quarantine: [".typeset"],
    fluidRangePx: [375, 1280],
    leadingMinNonLatin: 1.5,
    adapters: {
      tailwindV4: true,
    },
    fonts: {
      sans: {
        family: "Inter Variable",
        files: [{ src: "/fonts/inter-var.woff2", weight: "100 900", style: "normal" }],
        fallbackBase: "arial",
        preload: true,
        fallback: "system-ui, -apple-system, sans-serif",
      },
      display: {
        family: "Instrument Serif",
        files: [{ src: "/fonts/instrument-serif.woff2", weight: "400", style: "normal" }],
        fallbackBase: "times-new-roman",
        preload: false,
        fallback: "Georgia, serif",
      },
      mono: {
        hostVar: "--font-geist-mono",
        fallback: "ui-monospace, SFMono-Regular, Menlo, monospace",
      },
    },
    tags: {
      h1: {
        font: "sans",
        size: { min: 1.75, max: 2.25, unit: "svi" },
        leading: 1.12,
        weight: 600,
        tracking: "-0.025em",
        wrap: "balance",
        trim: true,
      },
      h2: {
        font: "sans",
        size: { min: 1.375, max: 1.625, unit: "svi" },
        leading: 1.2,
        weight: 600,
        tracking: "-0.02em",
        wrap: "balance",
        trim: true,
      },
      h3: {
        font: "sans",
        size: 1.125,
        leading: 1.25,
        weight: 600,
        tracking: "-0.015em",
        wrap: "balance",
      },
      h4: {
        font: "sans",
        size: 1.0,
        leading: 1.3,
        weight: 600,
        tracking: "-0.01em",
        wrap: "balance",
      },
      h5: { font: "sans", size: 0.9375, leading: 1.35, weight: 600 },
      h6: { font: "sans", size: 0.875, leading: 1.4, weight: 600 },
      p: { font: "sans", size: 0.9375, leading: 1.6, weight: 400, wrap: "pretty" },
      small: { font: "sans", size: 0.75, leading: 1.4, weight: 400 },
      code: { font: "mono", size: 0.875, leading: 1.5, weight: 400 },
      input: { font: "sans", size: 0.875, leading: 1.4, iosZoomSafe: true },
    },
    roles: {
      "title-sm": {
        font: "sans",
        size: 1.0,
        leading: 1.25,
        weight: 600,
        tracking: "-0.015em",
        wrap: "balance",
      },
      "body-sm": { font: "sans", size: 0.875, leading: 1.45, weight: 400 },
      "body-xs": { font: "sans", size: 0.75, leading: 1.4, weight: 400 },
      "mono-sm": { font: "mono", size: 0.8125, leading: 1.4, weight: 400, numeric: "tabular-nums" },
      label: { font: "sans", size: 0.875, leading: 1.2, weight: 500, trim: true },
      caption: { font: "sans", size: 0.75, leading: 1.4, weight: 400 },
      eyebrow: {
        font: "mono",
        size: 0.75,
        leading: 1.2,
        weight: 500,
        tracking: "0.08em",
        transform: "uppercase",
        trim: true,
      },
    },
    scopes: {
      app: {
        paths: ["src/app/(app)/**", "src/components/app/**"],
        exclusiveRoles: {
          kpi: {
            font: "sans",
            size: 1.75,
            leading: 1.05,
            weight: 600,
            tracking: "-0.03em",
            numeric: "tabular-nums",
            trim: true,
          },
        },
      },
      landing: {
        paths: ["src/app/(marketing)/**", "src/components/landing/**"],
        tags: {
          h1: {
            font: "display",
            size: { min: 2.25, max: 3.5, unit: "svi" },
            leading: 1.04,
            weight: 400,
            tracking: "-0.02em",
            wrap: "balance",
            trim: true,
          },
          p: { font: "sans", size: 1.0625, leading: 1.65, weight: 400, wrap: "pretty" },
        },
        exclusiveRoles: {
          heroDisplay: {
            font: "display",
            size: { min: 2.75, max: 4.5, unit: "svi" },
            leading: 1.0,
            weight: 400,
            tracking: "-0.03em",
            wrap: "balance",
            trim: true,
          },
        },
      },
    },
  };
}

describe("compileType (UI Typography Engine v1.9)", () => {
  it("compiles docs/02 §5.1 reference config with calibrated .woff2 fallbacks, hostVar bridge, quarantine, 16-prop roles, N-scope isolation, safety layer, preload, sidecar, and tailwind adapter", () => {
    const buffers = new Map<string, Uint8Array>([
      [
        "/fonts/inter-var.woff2",
        buildSyntheticWoff2({
          unitsPerEm: 2048,
          ascender: 1984,
          descender: -494,
          lineGap: 0,
          xAvgCharWidth: 968,
        }),
      ],
      [
        "/fonts/instrument-serif.woff2",
        buildSyntheticWoff2({
          unitsPerEm: 1000,
          ascender: 920,
          descender: -237,
          lineGap: 0,
          xAvgCharWidth: 354,
        }),
      ],
    ]);

    const result = compileType(
      [buildSpecReferenceTypeConfig()],
      buffers,
      (data) => new Uint8Array(brotliDecompressSync(data)),
    );

    expect(result.diagnostics).toEqual([]);
    expect(Object.keys(result.files)).toEqual([
      "styles/type/type.contract.json",
      "styles/type/type.generated.css",
      "styles/type/type.preload.json",
      "styles/type/type.tailwind.css",
    ]);

    const css = result.files["styles/type/type.generated.css"]!;
    const preloads = JSON.parse(
      result.files["styles/type/type.preload.json"]!,
    ) as TypePreloadEntry[];
    const sidecar = JSON.parse(
      result.files["styles/type/type.contract.json"]!,
    ) as TypeContractSidecar;
    const twCss = result.files["styles/type/type.tailwind.css"]!;

    // Manifest <= 20 lines, pure W3C CSS core, zero Tailwind directives, zero brand strings
    const manifestEndIdx = css.indexOf("*/");
    expect(css.slice(0, manifestEndIdx + 2).split("\n").length).toBeLessThanOrEqual(20);
    expect(css).toContain("@layer type.base, type.role, type.safety;");
    expect(css).not.toMatch(/@theme/i);
    expect(css).not.toMatch(/@utility/i);
    expect(css).not.toMatch(/tailwindcss/i);
    expect(css).not.toMatch(/satisium/i);
    expect(twCss).not.toMatch(/satisium/i);

    // Calibrated single-baseline fallbacks & hostVar bridge
    expect(css).toContain('font-family: "Inter Variable Fallback";');
    expect(css).toContain('src: local("Arial");');
    expect(css).toContain('font-family: "Instrument Serif Fallback";');
    expect(css).toContain('src: local("Times New Roman");');
    expect(css).toContain(
      "--type-font-mono: var(--font-geist-mono), ui-monospace, SFMono-Regular, Menlo, monospace;",
    );

    // Golden fluid clamps from docs/02 §5.2
    expect(css).toContain("clamp(1.75rem, calc(1.5428rem + 0.884svi), 2.25rem)");
    expect(css).toContain("clamp(2.25rem, calc(1.7320rem + 2.210svi), 3.5rem)");
    expect(css).toContain("clamp(2.75rem, calc(2.0249rem + 3.094svi), 4.5rem)");

    // Quarantine & real (0,1,1) [data-type-resume] restoration; editorial tags excluded
    expect(css).toContain(":where(h1:not(.typeset *, [data-type-ignore] *)),");
    expect(css).toContain("[data-type-resume] h1 {");
    expect(css).not.toMatch(/\bblockquote\b/);

    // 16-property atomic role reset & N-scope revert-layer neutralization
    expect(css).toContain('[data-type-role="eyebrow"] {');
    expect(css).toContain("font-optical-sizing: auto;");
    expect(css).toContain("text-box-trim: trim-both;");
    expect(css).toContain('[data-type-scope]:not([data-type-scope="app"]) [data-type-role="kpi"],');
    expect(css).toContain("font-family: revert-layer;");
    expect(css).toContain(
      '[data-type-scope="landing"] [data-type-scope]:not([data-type-scope="landing"]) [data-type-role="heroDisplay"],',
    );

    // @layer type.safety: coarse pointer, truncation descender guard, quarantined unitless leading (never '*')
    const safetyCss = css.slice(css.indexOf("@layer type.safety {"));
    expect(safetyCss).toContain("font-size: max(1rem, var(--type-input-size, 1rem));");
    expect(safetyCss).toContain(':where(.truncate, [class*="line-clamp-"], [data-type-truncate])');
    expect(safetyCss).toContain(
      "line-height: max(var(--_type-leading, 1.5), var(--type-leading-min));",
    );
    expect(safetyCss).not.toContain("!important");

    // Preload manifest matches docs/02 §5.5 (only inter-var has preload: true)
    expect(preloads).toEqual([
      {
        href: "/fonts/inter-var.woff2",
        as: "font",
        type: "font/woff2",
        crossorigin: "anonymous",
      },
    ]);

    // Sidecar contract matches docs/02 §5.4
    expect(sidecar.contractVersion).toBe(1);
    expect(sidecar.socket).toBe("type");
    expect(sidecar.specVersion).toBe("1.9");
    expect(sidecar.quarantine).toEqual([".typeset"]);
    expect(sidecar.tailwindV4Enabled).toBe(true);
    expect(sidecar.sharedRoles).toEqual([
      "title-sm",
      "body-sm",
      "body-xs",
      "mono-sm",
      "label",
      "caption",
      "eyebrow",
    ]);
    expect(sidecar.scopes["app"]).toEqual({
      paths: ["src/app/(app)/**", "src/components/app/**"],
      exclusiveRoles: ["kpi"],
    });
    expect(sidecar.scopes["landing"]).toEqual({
      paths: ["src/app/(marketing)/**", "src/components/landing/**"],
      exclusiveRoles: ["heroDisplay"],
    });

    // Tailwind v4 adapter matches docs/02 §5.5
    expect(twCss).toContain("@theme inline {");
    expect(twCss).toContain("--font-sans: var(--type-font-sans);");
    expect(twCss).toContain("--font-display: var(--type-font-display);");
    expect(twCss).toContain("--font-mono: var(--type-font-mono);");
  });

  it("supports opt-in scopeMode: 'scope', external font stacks, and omits tailwind.css when adapter disabled", () => {
    const base = buildSpecReferenceTypeConfig();
    const scopedExternal: TypeConfig = {
      ...base,
      scopeMode: "scope",
      adapters: { tailwindV4: false },
      fonts: {
        sans: {
          family: "Plus Jakarta Sans",
          external: true,
          fallback: "system-ui, sans-serif",
        },
        display: {
          family: "Instrument Serif",
          external: true,
          fallback: "Georgia, serif",
        },
        mono: {
          hostVar: "--font-geist-mono",
          fallback: "ui-monospace, monospace",
        },
      },
    };

    const result = compileType([scopedExternal]);
    const css = result.files["styles/type/type.generated.css"]!;
    const preloads = JSON.parse(
      result.files["styles/type/type.preload.json"]!,
    ) as TypePreloadEntry[];
    const sidecar = JSON.parse(
      result.files["styles/type/type.contract.json"]!,
    ) as TypeContractSidecar;

    expect(result.files["styles/type/type.tailwind.css"]).toBeUndefined();
    expect(preloads).toEqual([]);
    expect(sidecar.tailwindV4Enabled).toBe(false);
    expect(css).toContain("@scope (:root, [data-type-resume]) to (.typeset, [data-type-ignore]) {");
    expect(css).toContain(
      '@scope (:root:not([data-type-scope]), [data-type-scope="app"]) to ([data-type-scope]:not([data-type-scope="app"])) {',
    );
    expect(css).toContain(
      '@scope ([data-type-scope="landing"]) to ([data-type-scope]:not([data-type-scope="landing"])) {',
    );
  });

  it("is byte-for-byte deterministic across repeated runs and scrambled input key order", () => {
    const cfgA = buildSpecReferenceTypeConfig();
    const cfgB: TypeConfig = {
      ...cfgA,
      fonts: {
        mono: cfgA.fonts["mono"]!,
        display: cfgA.fonts["display"]!,
        sans: cfgA.fonts["sans"]!,
      },
      roles: Object.fromEntries(Object.entries(cfgA.roles).reverse()),
      tags: Object.fromEntries(Object.entries(cfgA.tags).reverse()),
    };

    const run1 = compileType([cfgA]);
    const run2 = compileType([cfgB]);
    expect(run1.files).toEqual(run2.files);
  });

  it("throws clear DesignSystemError on missing Tier 1 font slots, tags, roles, unknown font references, and exclusive role collisions", () => {
    const base = buildSpecReferenceTypeConfig();

    const missingMono: TypeConfig = { ...base, fonts: { sans: base.fonts["sans"]! } };
    expect(() => compileType([missingMono])).toThrowError(DesignSystemError);

    const missingTag: TypeConfig = {
      ...base,
      tags: Object.fromEntries(Object.entries(base.tags).filter(([k]) => k !== "h6")),
    };
    expect(() => compileType([missingTag])).toThrowError(DesignSystemError);

    const missingRole: TypeConfig = {
      ...base,
      roles: Object.fromEntries(Object.entries(base.roles).filter(([k]) => k !== "eyebrow")),
    };
    expect(() => compileType([missingRole])).toThrowError(DesignSystemError);

    const collidingExclusive: TypeConfig = {
      ...base,
      scopes: {
        ...base.scopes,
        landing: {
          ...base.scopes!["landing"]!,
          exclusiveRoles: {
            eyebrow: { font: "sans", size: 0.75, leading: 1.2 },
          },
        },
      },
    };
    try {
      compileType([collidingExclusive]);
      expect.fail("Expected EXCLUSIVE_ROLE_COLLISION");
    } catch (err) {
      expect(err).toBeInstanceOf(DesignSystemError);
      expect((err as DesignSystemError).code).toBe("EXCLUSIVE_ROLE_COLLISION");
    }
  });
});
