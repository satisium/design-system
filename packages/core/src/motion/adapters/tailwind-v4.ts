import { createVirtualFileMap } from "../../shared/virtual-fs.js";
import type { MotionAdapter, ResolvedMotionIR, TailwindV4MotionAdapterOptions } from "../types.js";

/** Opt-in Tailwind v4 `@utility` adapter for Motion Engine v1.6. */
export const tailwindV4MotionAdapter: MotionAdapter<TailwindV4MotionAdapterOptions> = (
  ir: ResolvedMotionIR,
  options: TailwindV4MotionAdapterOptions,
) => {
  if (!options.enabled) {
    return createVirtualFileMap({});
  }

  const lines: string[] = [
    "/* Optional Tailwind v4 Adapter — Motion Engine v1.6 */",
    "/* Emits @utility motion-* in @layer utilities, cleanly overriding @layer motion.base by cascade layer order */",
    "",
    "@utility motion-instant {",
    "  transition-property: color, background-color, border-color, opacity;",
    "  transition-duration: var(--motion-instant-enter);",
    "  transition-timing-function: var(--motion-curve-out);",
    "}",
    "",
    "@utility motion-micro {",
    "  transition-property: color, background-color, border-color, opacity, transform, scale, translate;",
    "  transition-duration: var(--motion-micro-enter);",
    "  transition-timing-function: var(--motion-curve-out);",
    "}",
    "",
    "/* Strictly a scale modifier — composes cleanly with motion-micro or motion-spring-* */",
    "@utility motion-press {",
    '  &:active:not(:disabled, [aria-disabled="true"], [data-disabled]) {',
    "    scale: var(--motion-press-scale);",
    "  }",
    "}",
  ];

  for (const springName of ir.springOrder) {
    const props =
      springName === "drawer"
        ? "transform, scale, translate, opacity"
        : "transform, scale, translate, opacity, clip-path";
    lines.push(
      "",
      `@utility motion-spring-${springName} {`,
      `  transition-property: ${props};`,
      `  transition-duration: var(--motion-spring-${springName}-duration);`,
      `  transition-timing-function: var(--motion-spring-${springName}-ease);`,
      "}",
    );
  }

  return createVirtualFileMap({
    "styles/motion/motion.tailwind.css": lines.join("\n"),
  });
};
