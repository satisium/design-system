import { describe, expect, it } from "vitest";
import { compileTypeset, DesignSystemError } from "../index.js";

describe("compileTypeset (Typeset Compiler v1.0)", () => {
  it("emits zero files when typeset is omitted", () => {
    const res = compileTypeset({ fonts: {} });
    expect(res.files).toEqual({});
    expect(res.meta?.skipped).toBe(true);
  });

  it("compiles quarantined styles/typeset.css consuming font, color, surface, and motion tokens", () => {
    const res = compileTypeset({
      fonts: {
        sans: { hostVar: "--font-inter", fallback: "system-ui, sans-serif" },
        heading: { hostVar: "--font-jakarta", fallback: "system-ui, sans-serif" },
        mono: { hostVar: "--font-mono", fallback: "ui-monospace, monospace" },
      },
      typeset: {
        selector: ".typeset",
        blockquote: { italic: false },
      },
    });

    const css = res.files["styles/typeset.css"]!;
    expect(res.meta?.skipped).toBe(false);
    expect(res.meta?.selector).toBe(".typeset");
    expect(css).toContain(":not([data-type-resume], [data-type-resume] *)");
    expect(css).toContain("var(--type-font-sans, var(--font-inter), system-ui, sans-serif)");
    expect(css).toContain("var(--surface-radius-xl)");
    expect(css).toContain("var(--motion-instant-enter)");
    expect(css).toContain("var(--motion-curve-out)");
    expect(css).not.toContain("font-style: italic;");
    expect(css).not.toMatch(/satisium/i);
  });

  it("rejects unsafe selectors and invalid rem values with DesignSystemError", () => {
    expect(() =>
      compileTypeset({ typeset: { selector: ".typeset; body {}" } }),
    ).toThrow(DesignSystemError);
    expect(() =>
      compileTypeset({ typeset: { selector: "typeset" } }),
    ).toThrow(DesignSystemError);
    expect(() =>
      compileTypeset({ typeset: { scale: { body: { size: -1 } } } }),
    ).toThrow(DesignSystemError);
  });
});
