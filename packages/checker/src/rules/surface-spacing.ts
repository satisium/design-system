import { isIgnoredLine } from "../lexer.js";
import type { LexedFile, Violation } from "../types.js";
import { parseTailwindToken } from "./helpers.js";

export const TW_ARBITRARY_SURFACE_RE =
  /^(?:rounded(?:-(?:t|r|b|l|tl|tr|br|bl|s|e|ss|se|es|ee))?|shadow)-\[.+\]$/;

/**
 * Evaluates static `surface.css` v1.3 bracket hygiene (`rounded-[...]`, `shadow-[...]`).
 * Gated strictly on `styles/surface.css` or `src/styles/surface.css` presence on disk
 * (zero coupling to `motion.contract.json`).
 */
export function checkSurfaceRules(lexed: LexedFile, relPath: string): Violation[] {
  const violations: Violation[] = [];

  for (const cls of lexed.classTokens) {
    const parsed = parseTailwindToken(cls.token);
    if (!TW_ARBITRARY_SURFACE_RE.test(parsed.base)) continue;
    if (
      isIgnoredLine(lexed.ignoreDirectives, "color", cls.line) ||
      isIgnoredLine(lexed.ignoreDirectives, "motion", cls.line)
    ) {
      continue;
    }
    violations.push({
      filePath: relPath,
      line: cls.line,
      socket: "surface",
      rule: "surface/arbitrary-bracket",
      severity: "error",
      message: `Arbitrary surface bracket "${cls.token}". Use surface.css radius/shadow tokens instead.`,
    });
  }

  return violations;
}
