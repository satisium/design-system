import { isIgnoredLine } from "../lexer.js";
import { getRuleProfile, type LexedFile, type Violation } from "../types.js";
import {
  isTailwindColorUtility,
  RAW_COLOR_LITERAL_RE,
  TW_ARBITRARY_COLOR_RE,
  TW_BARE_BW_OPAQUE_RE,
  TW_DEFAULT_PALETTE_RE,
} from "./color.js";
import { parseTailwindToken } from "./helpers.js";
import {
  LAYOUT_PROPERTIES,
  LAYOUT_PROP_IN_VALUE_RE,
  NUCLEAR_DURATION_RE,
  TW_ARBITRARY_SPACING_RE,
  TW_DURATION_ARBITRARY_RE,
  TW_EASE_ARBITRARY_RE,
  TW_LAYOUT_TRANSITION_RE,
} from "./motion.js";
import { TW_ARBITRARY_SURFACE_RE } from "./surface-spacing.js";
import {
  TW_LEADING_ARBITRARY_RE,
  TW_TEXT_ARBITRARY_SIZE_RE,
  TW_TRACKING_ARBITRARY_RE,
} from "./typography.js";

/**
 * Standalone `/ds/guard.json` auto-detect ruleset (active when ZERO `*.contract.json` sidecars exist).
 * Enforces anti-drift guardrails on existing `shadcn` repos without forcing CSS migration
 * (e.g. standard `text-sm` / `leading-none` remain allowed; arbitrary `text-[...]` / `bg-zinc-*` /
 * `dark:*` color overrides / `transition-all` / inline magic springs are blocked).
 */
export function checkShadcnGuardRules(lexed: LexedFile, relPath: string): Violation[] {
  const violations: Violation[] = [];

  const pushColor = (line: number, rule: string, message: string): void => {
    if (isIgnoredLine(lexed.ignoreDirectives, "color", line)) return;
    violations.push({
      filePath: relPath,
      line,
      column: 1,
      endLine: line,
      socket: "guard",
      rule,
      profile: getRuleProfile(rule),
      severity: "error",
      message,
    });
  };
  const pushType = (line: number, rule: string, message: string): void => {
    if (isIgnoredLine(lexed.ignoreDirectives, "type", line)) return;
    violations.push({
      filePath: relPath,
      line,
      column: 1,
      endLine: line,
      socket: "guard",
      rule,
      profile: getRuleProfile(rule),
      severity: "error",
      message,
    });
  };
  const pushMotion = (line: number, rule: string, message: string): void => {
    if (isIgnoredLine(lexed.ignoreDirectives, "motion", line)) return;
    violations.push({
      filePath: relPath,
      line,
      column: 1,
      endLine: line,
      socket: "guard",
      rule,
      profile: getRuleProfile(rule),
      severity: "error",
      message,
    });
  };

  for (const decl of lexed.cssDeclarations) {
    if (
      (decl.property === "color" ||
        decl.property === "background" ||
        decl.property === "background-color" ||
        decl.property === "border-color") &&
      RAW_COLOR_LITERAL_RE.test(decl.value)
    ) {
      pushColor(
        decl.line,
        "guard/raw-color-literal",
        `Raw color literal in "${decl.property}: ${decl.value}". Use semantic CSS tokens.`,
      );
    }

    if (decl.property === "transition" || decl.property === "transition-property") {
      if (/\ball\b/i.test(decl.value)) {
        pushMotion(
          decl.line,
          "guard/transition-all",
          `Forbidden "${decl.property}: ${decl.value}". Transition compositor properties only.`,
        );
      } else if (LAYOUT_PROP_IN_VALUE_RE.test(decl.value)) {
        pushMotion(
          decl.line,
          "guard/layout-animation",
          `Layout-thrashing transition "${decl.property}: ${decl.value}".`,
        );
      }
    }

    if (decl.inKeyframes && LAYOUT_PROPERTIES.has(decl.property)) {
      pushMotion(
        decl.line,
        "guard/layout-animation",
        `Layout-thrashing @keyframes property "${decl.property}".`,
      );
    }

    if (
      (decl.property === "transition-duration" || decl.property === "animation-duration") &&
      decl.important &&
      NUCLEAR_DURATION_RE.test(decl.value.trim())
    ) {
      pushMotion(
        decl.line,
        "guard/nuclear-reduced-motion",
        `Nuclear "${decl.property}: ${decl.value} !important" breaks unmount hooks.`,
      );
    }
  }

  for (const style of lexed.inlineStyles) {
    if (
      (style.property === "color" ||
        style.property === "background" ||
        style.property === "backgroundColor" ||
        style.property === "borderColor") &&
      RAW_COLOR_LITERAL_RE.test(style.value)
    ) {
      pushColor(
        style.line,
        "guard/raw-color-literal",
        `Raw color literal in inline style "${style.property}: ${style.value}".`,
      );
    }
  }

  for (const sp of lexed.inlineSprings) {
    pushMotion(
      sp.line,
      "guard/inline-magic-spring",
      `Inline magic spring "${sp.snippet}". Centralize motion physics tokens.`,
    );
  }

  for (const cls of lexed.classTokens) {
    const parsed = parseTailwindToken(cls.token);

    if (TW_DEFAULT_PALETTE_RE.test(parsed.base)) {
      pushColor(
        cls.line,
        "guard/unregistered-palette",
        `Unregistered Tailwind palette "${cls.token}". Use semantic shadcn tokens.`,
      );
      continue;
    }
    if (TW_ARBITRARY_COLOR_RE.test(parsed.base)) {
      pushColor(
        cls.line,
        "guard/arbitrary-color-bracket",
        `Arbitrary color bracket "${cls.token}". Use semantic shadcn tokens.`,
      );
      continue;
    }
    if (TW_BARE_BW_OPAQUE_RE.test(parsed.base)) {
      pushColor(
        cls.line,
        "guard/bare-black-white",
        `Bare opaque "${cls.token}". Use semantic background/foreground tokens.`,
      );
      continue;
    }
    if (parsed.variants.includes("dark") && isTailwindColorUtility(parsed.base)) {
      pushColor(
        cls.line,
        "guard/manual-dark-override",
        `Manual dark:* color override "${cls.token}". Use semantic CSS variable tokens.`,
      );
      continue;
    }

    if (
      TW_TEXT_ARBITRARY_SIZE_RE.test(parsed.base) ||
      TW_LEADING_ARBITRARY_RE.test(parsed.base) ||
      TW_TRACKING_ARBITRARY_RE.test(parsed.unsignedBase)
    ) {
      pushType(
        cls.line,
        "guard/arbitrary-type-bracket",
        `Arbitrary typography bracket "${cls.token}". Use standard typography scale utilities.`,
      );
      continue;
    }

    if (parsed.base === "transition-all") {
      pushMotion(cls.line, "guard/transition-all", `Forbidden "${cls.token}".`);
      continue;
    }
    if (TW_LAYOUT_TRANSITION_RE.test(parsed.base)) {
      pushMotion(
        cls.line,
        "guard/layout-animation",
        `Layout-thrashing transition utility "${cls.token}".`,
      );
      continue;
    }
    if (TW_DURATION_ARBITRARY_RE.test(parsed.base) || TW_EASE_ARBITRARY_RE.test(parsed.base)) {
      pushMotion(
        cls.line,
        "guard/arbitrary-timing-bracket",
        `Arbitrary timing bracket "${cls.token}".`,
      );
      continue;
    }
    if (TW_ARBITRARY_SPACING_RE.test(parsed.unsignedBase)) {
      pushMotion(
        cls.line,
        "guard/arbitrary-spacing-bracket",
        `Arbitrary spacing bracket "${cls.token}".`,
      );
      continue;
    }
    if (TW_ARBITRARY_SURFACE_RE.test(parsed.base)) {
      pushColor(
        cls.line,
        "guard/arbitrary-surface-bracket",
        `Arbitrary surface bracket "${cls.token}".`,
      );
    }
  }

  return violations;
}
