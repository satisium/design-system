import { describe, expect, it } from "vitest";
import { compileSurface, DesignSystemError } from "../index.js";

describe("compileSurface (Surface v1.3)", () => {
  it("emits default styles/surface.css with @layer surface, --radius: 0.5rem, light-dark() and 4-pass legacy fallback", () => {
    const result = compileSurface();
    const css = result.files["styles/surface.css"];

    expect(css).toBeDefined();
    expect(result.diagnostics).toEqual([]);
    expect(result.meta).toEqual({ radius: "0.5rem", specVersion: "1.3" });

    expect(css).toContain("@layer surface;");
    expect(css).toContain("--radius: 0.5rem;");
    expect(css).toContain("@supports (color: light-dark(black, white))");
    expect(css).toContain("@supports not (color: light-dark(black, white))");
    expect(css).toContain('.dark,\n    [data-theme="dark"]');
    expect(css).toContain('[data-color-mode="dark"] [data-color-mode="invert"]');
    expect(css).toContain('[data-color-mode="light"] [data-color-mode="invert"]');
  });

  it("resolves radius across a resolved config chain", () => {
    const result = compileSurface([{ radius: "0.75rem" }, { radius: "0.25rem" }]);
    const css = result.files["styles/surface.css"];

    expect(result.meta?.radius).toBe("0.25rem");
    expect(css).toContain("--radius: 0.25rem;");
  });

  it("rejects invalid or CSS-injection radius strings with DesignSystemError('INVALID_SURFACE_RADIUS')", () => {
    for (const badRadius of ["0.5rem; } body { color: red", "", "   ", "url(x)", "@import 'a'"]) {
      try {
        compileSurface([{ radius: badRadius }]);
        expect.fail(`Expected INVALID_SURFACE_RADIUS for "${badRadius}"`);
      } catch (err) {
        expect(err).toBeInstanceOf(DesignSystemError);
        expect((err as DesignSystemError).code).toBe("INVALID_SURFACE_RADIUS");
      }
    }
  });

  it("emits zero @theme, @utility, tailwindcss, or satisium strings and is byte-for-byte deterministic", () => {
    const first = compileSurface([{ radius: "0.625rem" }]);
    const second = compileSurface([{ radius: "0.625rem" }]);
    const css = first.files["styles/surface.css"] ?? "";

    expect(css).not.toMatch(/@theme/i);
    expect(css).not.toMatch(/@utility/i);
    expect(css).not.toMatch(/tailwindcss/i);
    expect(css).not.toMatch(/satisium/i);
    expect(css).toBe(second.files["styles/surface.css"]);
  });
});
