import { describe, expect, it } from "vitest";
import { compileSurfaceV2, DesignSystemError, isSurfaceV2Config } from "../index.js";

describe("compileSurfaceV2 (Surface Compiler v2.0)", () => {
  it("emits minimal v2.0 surface files from just radius", () => {
    const res = compileSurfaceV2({ radius: "0.5rem" });
    const css = res.files["styles/surface/surface.generated.css"]!;
    const tw = res.files["styles/surface/surface.tailwind.css"]!;
    const contract = JSON.parse(res.files["styles/surface/surface.contract.json"]!);

    expect(css).toBeDefined();
    expect(tw).toBeDefined();
    expect(contract.contractVersion).toBe(1);
    expect(contract.socket).toBe("surface");
    expect(contract.specVersion).toBe("2.0");
    expect(contract.radius).toBe("0.5rem");
    expect(contract.elevation.mode).toBe("box");
    expect(contract.borders.default).toBe("hairline");
    expect(css).toContain("--radius: 0.5rem;");
    expect(css).not.toContain("corner-shape");
    expect(css).not.toContain("progressive-blur");
    expect(css).not.toContain("surface-z-");
    expect(css).not.toMatch(/satisium/i);
  });

  it("emits full opt-in surface modules (superellipse, drop elevation, custom, glass, layers, scrollbar, roles)", () => {
    const res = compileSurfaceV2({
      radius: "0.625rem",
      cornerShape: "superellipse(1.35)",
      elevation: {
        mode: "drop",
        darkMode: "none",
        zeroDefaultShadows: true,
        custom: {
          fold: {
            light: "0 1px 0 oklch(0 0 0 / 0.08)",
            dark: "0 1px 0 oklch(1 0 0 / 0.08)",
          },
        },
      },
      borders: { default: "none", severity: "warning" },
      glass: {
        blur: { sm: "8px", md: "16px" },
        edgeFade: { default: "6px" },
      },
      layers: { base: 0, overlay: 40, modal: 50 },
      scrollbar: { width: "6px", radius: "sm", track: "transparent" },
      roles: {
        popover: { radius: "xl", elevation: "md", blur: "md" },
      },
    });

    const css = res.files["styles/surface/surface.generated.css"]!;
    const tw = res.files["styles/surface/surface.tailwind.css"]!;
    const contract = JSON.parse(res.files["styles/surface/surface.contract.json"]!);

    expect(css).toContain("corner-shape: superellipse(1.35);");
    expect(css).toContain("--surface-drop-xl:");
    expect(css).toContain("--surface-shadow-fold:");
    expect(css).toContain("--surface-blur-md: 16px;");
    expect(css).toContain(".progressive-blur-top");
    expect(css).toContain("--surface-z-modal: 50;");
    expect(css).toContain("scrollbar-width: thin;");
    expect(css).toContain('[data-surface-role="popover"]');
    expect(tw).toContain("--shadow-md: none;");
    expect(tw).toContain("@utility surface-drop-xl");
    expect(tw).toContain("@utility surface-glass-md");
    expect(tw).toContain("@utility surface-z-modal");
    expect(contract.elevation.mode).toBe("drop");
    expect(contract.elevation.darkMode).toBe("none");
    expect(contract.borders.default).toBe("none");
    expect(contract.glass.blurSteps).toEqual(["sm", "md"]);
    expect(contract.roles).toEqual(["popover"]);
  });

  it("omits tailwind adapter when adapters.tailwindV4 is false", () => {
    const res = compileSurfaceV2({ radius: "0.5rem", adapters: { tailwindV4: false } });
    expect(Object.keys(res.files).sort()).toEqual([
      "styles/surface/surface.contract.json",
      "styles/surface/surface.generated.css",
    ]);
  });

  it("rejects CSS injection and invalid references with DesignSystemError", () => {
    expect(() => compileSurfaceV2({ radius: "0.5rem; color: red" })).toThrow(DesignSystemError);
    expect(() => compileSurfaceV2({ radiusSteps: { bad: "10" } })).toThrow(DesignSystemError);
    expect(() =>
      compileSurfaceV2({ roles: { card: { radius: "nonexistent" } } }),
    ).toThrow(DesignSystemError);
    expect(() =>
      compileSurfaceV2({ elevation: { mode: "box" }, roles: { card: { elevation: "2xl" } } }),
    ).toThrow(DesignSystemError);
  });

  it("detects v2.0 surface configs cleanly via isSurfaceV2Config", () => {
    expect(isSurfaceV2Config({ radius: "0.5rem" })).toBe(false);
    expect(isSurfaceV2Config({ radius: "0.625rem", cornerShape: "superellipse(1.35)" })).toBe(true);
    expect(isSurfaceV2Config({ radius: "0.5rem", elevation: { mode: "drop" } })).toBe(true);
  });
});
