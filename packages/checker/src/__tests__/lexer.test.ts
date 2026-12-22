import { describe, expect, it } from "vitest";
import { classifyFileKind, isIgnoredLine, lexFile } from "../index.js";

describe("packages/checker single-pass zero-dep lexer", () => {
  it("classifies css, script, markup, and unknown file extensions accurately", () => {
    expect(classifyFileKind("src/styles/globals.css")).toBe("css");
    expect(classifyFileKind("src/components/Card.tsx")).toBe("script");
    expect(classifyFileKind("src/components/Card.vue")).toBe("markup");
    expect(classifyFileKind("src/pages/index.astro")).toBe("markup");
    expect(classifyFileKind("README.md")).toBe("unknown");
  });

  it("extracts @layer statements, declarations, !important, @keyframes, prefers-reduced-motion, var() refs, and ignore directives from CSS", () => {
    const css = [
      "@layer theme, base, surface, color.base, type.base, type.role, motion.base, components, color.safety, type.safety, motion.safety, utilities;",
      "/* color-engine-ignore: brand gradient preview */",
      ".card { color: #ff0000; background: var(--hero-glow); }",
      "@keyframes slide { from { width: 100px; } to { width: 200px; } }",
      "@media (prefers-reduced-motion: reduce) {",
      "  * { transition-duration: 0.001ms !important; }",
      "}",
    ].join("\n");

    const lexed = lexFile("src/styles/custom.css", css);
    expect(lexed.cssLayers).toEqual([
      {
        line: 1,
        layers: [
          "theme",
          "base",
          "surface",
          "color.base",
          "type.base",
          "type.role",
          "motion.base",
          "components",
          "color.safety",
          "type.safety",
          "motion.safety",
          "utilities",
        ],
      },
    ]);

    expect(isIgnoredLine(lexed.ignoreDirectives, "color", 3)).toBe(true);
    expect(isIgnoredLine(lexed.ignoreDirectives, "color", 4)).toBe(false);

    expect(lexed.cssDeclarations).toEqual([
      {
        property: "color",
        value: "#ff0000",
        line: 3,
        important: false,
        inKeyframes: false,
        inReducedMotion: false,
      },
      {
        property: "background",
        value: "var(--hero-glow)",
        line: 3,
        important: false,
        inKeyframes: false,
        inReducedMotion: false,
      },
      {
        property: "width",
        value: "100px",
        line: 4,
        important: false,
        inKeyframes: true,
        inReducedMotion: false,
      },
      {
        property: "width",
        value: "200px",
        line: 4,
        important: false,
        inKeyframes: true,
        inReducedMotion: false,
      },
      {
        property: "transition-duration",
        value: "0.001ms",
        line: 6,
        important: true,
        inKeyframes: false,
        inReducedMotion: true,
      },
    ]);
    expect(lexed.cssVarRefs).toEqual([{ name: "--hero-glow", line: 3 }]);
  });

  it("skips JS/HTML comments, inline SVG paint attributes, WebGL/GLSL shaders, Canvas 2D color calls, and non-class strings", () => {
    const noisyTsx = `
      // bg-zinc-900 transition-all text-sm style={{ color: "#123456" }}
      /* font-size: 18px; stiffness: 400, damping: 20 */
      const docs = "Never write bg-zinc-900 or #ff0000 or transition-all";
      const frag = glsl\`
        precision mediump float;
        void main() { gl_FragColor = vec4(1.0); /* bg-red-500 #ff0000 */ }
      \`;
      export function draw(ctx: CanvasRenderingContext2D) {
        ctx.fillStyle = "#ff00ff";
        ctx.strokeStyle = "rgb(10, 20, 30)";
        ctx.addColorStop(0, "#000000");
      }
      export function Icon() {
        return (
          <svg className="text-muted-foreground" viewBox="0 0 24 24">
            <path fill="#000000" stroke="#ffffff" d="M0 0h24v24H0z" />
          </svg>
        );
      }
    `;

    const lexed = lexFile("src/components/Icon.tsx", noisyTsx);
    expect(lexed.classTokens.map((t) => t.token)).toEqual(["text-muted-foreground"]);
    expect(lexed.inlineStyles).toEqual([]);
    expect(lexed.inlineSprings).toEqual([]);
    expect(lexed.bareCode).not.toContain("gl_FragColor");
    expect(lexed.bareCode).not.toContain("bg-zinc-900");
  });

  it("extracts className/cn/cva tokens, JSX style objects, data-* attributes, inline magic springs, and ignore directives", () => {
    const tsx = [
      'import { cn } from "./utils";',
      'const variants = cva("text-sm p-[13px]", { variants: { active: { true: "bg-zinc-900" } } });',
      "export function Card({ open }: { open: boolean }) {",
      "  // motion-engine-ignore: pointer drag spring",
      '  const spring = { type: "spring", stiffness: 350, damping: 25 };',
      "  return (",
      '    <section data-color-scope="app" data-type-role="heroDisplay" data-motion-hero>',
      '      <div className={cn("motion-micro", open ? "dark:bg-black" : "bg-[var(--hero-glow)]")} style={{ fontSize: "15px", color: "#333" }} />',
      "    </section>",
      "  );",
      "}",
    ].join("\n");

    const lexed = lexFile("src/components/app/Card.tsx", tsx);
    expect(lexed.classTokens.map((t) => t.token)).toEqual([
      "motion-micro",
      "dark:bg-black",
      "bg-[var(--hero-glow)]",
      "text-sm",
      "p-[13px]",
      "bg-zinc-900",
    ]);
    expect(lexed.inlineStyles).toEqual([
      { property: "fontSize", value: "15px", line: 8 },
      { property: "color", value: "#333", line: 8 },
    ]);
    expect(lexed.dataAttributes).toEqual([
      { name: "data-color-scope", value: "app", line: 7 },
      { name: "data-type-role", value: "heroDisplay", line: 7 },
      { name: "data-motion-hero", value: null, line: 7 },
    ]);
    expect(lexed.cssVarRefs).toEqual([{ name: "--hero-glow", line: 8 }]);
    expect(lexed.inlineSprings).toHaveLength(1);
    expect(lexed.inlineSprings[0]!.line).toBe(5);
    expect(isIgnoredLine(lexed.ignoreDirectives, "motion", 5)).toBe(true);
  });

  it("lexes embedded <style> blocks and HTML style attributes in Vue/Astro/Svelte markup files with accurate line numbers", () => {
    const vue = [
      "<template>",
      "  <!-- type-engine-ignore: decorative 404 watermark -->",
      '  <div class="text-lg" style="letter-spacing: 0.2em">404</div>',
      "</template>",
      "<style scoped>",
      ".box {",
      "  background: #abcdef;",
      "}",
      "</style>",
    ].join("\n");

    const lexed = lexFile("src/components/NotFound.vue", vue);
    expect(lexed.classTokens).toEqual([{ token: "text-lg", line: 3 }]);
    expect(lexed.inlineStyles).toEqual([{ property: "letter-spacing", value: "0.2em", line: 3 }]);
    expect(isIgnoredLine(lexed.ignoreDirectives, "type", 3)).toBe(true);
    expect(lexed.cssDeclarations).toEqual([
      {
        property: "background",
        value: "#abcdef",
        line: 7,
        important: false,
        inKeyframes: false,
        inReducedMotion: false,
      },
    ]);
  });

  it("splits adjacent arbitrary-variant Tailwind classes without fusing them or breaking arbitrary value brackets", () => {
    const tsx = [
      "export function CodeBlock() {",
      "  return (",
      '    <pre className="[&_span.line]:px-4[&_span.line]:min-h-[1.5rem] bg-white/50[&_svg]:size-4 p-4[data-state=open]:bg-card min-h-[calc(100vh-4rem)][&_a]:underline hover:[&_svg]:size-4 bg-[#fff]" />',
      "  );",
      "}",
    ].join("\n");

    const lexed = lexFile("src/components/CodeBlock.tsx", tsx);
    expect(lexed.classTokens.map((t) => t.token)).toEqual([
      "[&_span.line]:px-4",
      "[&_span.line]:min-h-[1.5rem]",
      "bg-white/50",
      "[&_svg]:size-4",
      "p-4",
      "[data-state=open]:bg-card",
      "min-h-[calc(100vh-4rem)]",
      "[&_a]:underline",
      "hover:[&_svg]:size-4",
      "bg-[#fff]",
    ]);
  });
});
