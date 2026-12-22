import { resolveMatchedScopes, type MotionSidecarContract } from "../contracts.js";
import { isIgnoredLine } from "../lexer.js";
import { getRuleProfile, type LexedFile, type Violation } from "../types.js";
import { findIdentifierLines, parseTailwindToken } from "./helpers.js";

export const LAYOUT_PROPERTIES = new Set([
  "width",
  "height",
  "top",
  "left",
  "right",
  "bottom",
  "margin",
  "margin-top",
  "margin-right",
  "margin-bottom",
  "margin-left",
  "margin-inline",
  "margin-block",
  "padding",
  "padding-top",
  "padding-right",
  "padding-bottom",
  "padding-left",
  "padding-inline",
  "padding-block",
]);

export const LAYOUT_PROP_IN_VALUE_RE =
  /\b(?:width|height|top|left|right|bottom|margin(?:-(?:top|right|bottom|left|inline|block))?|padding(?:-(?:top|right|bottom|left|inline|block))?)\b/i;

export const NUCLEAR_DURATION_RE = /^(?:0(?:m?s)?|0\.00?\d+ms|0\.000\d+s)$/i;
export const TW_DURATION_RE = /^duration-.+$/;
export const TW_DURATION_ARBITRARY_RE = /^duration-\[.+\]$/;
export const TW_EASE_RE = /^ease-.+$/;
export const TW_EASE_ARBITRARY_RE = /^ease-\[.+\]$/;
export const TW_DELAY_RE = /^delay-.+$/;
export const TW_LAYOUT_TRANSITION_RE =
  /^transition-\[.*(?:width|height|top|left|right|bottom|margin|padding).*\]$/i;
export const TW_ARBITRARY_SPACING_RE =
  /^(?:p|px|py|pt|pr|pb|pl|ps|pe|m|mx|my|mt|mr|mb|ml|ms|me|gap|gap-x|gap-y|space-x|space-y)-\[.+\]$/;

export interface MotionRuleOptions {
  readonly contract: MotionSidecarContract;
  readonly tailwindActive: boolean;
}

/** Evaluates Motion Engine v1.6 rules against a single lexed file. */
export function checkMotionRules(
  lexed: LexedFile,
  relPath: string,
  options: MotionRuleOptions,
): Violation[] {
  const violations: Violation[] = [];
  const { contract, tailwindActive } = options;

  const push = (line: number, rule: string, message: string, suggestion?: string): void => {
    if (isIgnoredLine(lexed.ignoreDirectives, "motion", line)) return;
    violations.push({
      filePath: relPath,
      line,
      column: 1,
      endLine: line,
      socket: "motion",
      rule,
      profile: getRuleProfile(rule),
      severity: "error",
      message,
      ...(suggestion !== undefined ? { suggestion } : {}),
    });
  };

  // 1. Host @layer ordering check
  for (const stmt of lexed.cssLayers) {
    const baseIdx = stmt.layers.indexOf("motion.base");
    const compIdx = stmt.layers.indexOf("components");
    const safetyIdx = stmt.layers.indexOf("motion.safety");
    if (safetyIdx !== -1 && compIdx !== -1 && safetyIdx < compIdx) {
      push(
        stmt.line,
        "motion/layer-order",
        '@layer order violation: "motion.safety" must be declared after "components".',
      );
    }
    if (safetyIdx !== -1 && baseIdx !== -1 && safetyIdx < baseIdx) {
      push(
        stmt.line,
        "motion/layer-order",
        '@layer order violation: "motion.safety" must be declared after "motion.base".',
      );
    }
  }

  // 2. Core CSS transition-all, layout animation, and nuclear reduced-motion reset bans
  for (const decl of lexed.cssDeclarations) {
    if (decl.property === "transition" || decl.property === "transition-property") {
      if (/\ball\b/i.test(decl.value)) {
        push(
          decl.line,
          "motion/transition-all",
          `Forbidden "${decl.property}: ${decl.value}". Use registered compositor-only .motion-* utilities.`,
        );
      } else if (LAYOUT_PROP_IN_VALUE_RE.test(decl.value)) {
        push(
          decl.line,
          "motion/layout-animation",
          `Layout-thrashing transition "${decl.property}: ${decl.value}". Animate transform/scale/translate/opacity/clip-path only.`,
        );
      }
    }

    if (decl.inKeyframes && LAYOUT_PROPERTIES.has(decl.property)) {
      push(
        decl.line,
        "motion/layout-animation",
        `Layout-thrashing @keyframes property "${decl.property}". Animate compositor properties only.`,
      );
    }

    if (
      (decl.property === "transition-duration" || decl.property === "animation-duration") &&
      decl.important &&
      NUCLEAR_DURATION_RE.test(decl.value.trim())
    ) {
      push(
        decl.line,
        "motion/nuclear-reduced-motion",
        `Nuclear "${decl.property}: ${decl.value} !important" breaks animationend/transitionend unmount hooks. Use @layer motion.safety (120ms).`,
      );
    }
  }

  // 3. Core inline style transition-all / layout ban
  for (const style of lexed.inlineStyles) {
    if (
      style.property === "transition" ||
      style.property === "transitionProperty" ||
      style.property === "transition-property"
    ) {
      if (/\ball\b/i.test(style.value)) {
        push(
          style.line,
          "motion/transition-all",
          `Forbidden inline "${style.property}: ${style.value}". Use registered .motion-* utilities.`,
        );
      } else if (LAYOUT_PROP_IN_VALUE_RE.test(style.value)) {
        push(
          style.line,
          "motion/layout-animation",
          `Layout-thrashing inline transition "${style.property}: ${style.value}".`,
        );
      }
    }
  }

  // 4. Core inline magic spring tuple ban
  for (const sp of lexed.inlineSprings) {
    push(
      sp.line,
      "motion/inline-magic-spring",
      `Inline magic spring object "${sp.snippet}". Import registered physics from styles/motion/motion.generated.ts.`,
    );
  }

  // 4b. MotionConfig reducedMotion="user" check
  for (const mc of lexed.motionConfigs) {
    if (mc.isExplicitInvalid) {
      push(
        mc.line,
        "motion/require-motion-config",
        '<MotionConfig> must specify reducedMotion="user" — see .agents/skills/motion/SKILL.md §4.',
      );
    }
  }

  // 5. Opt-in Tailwind v4 motion & spacing rules
  if (tailwindActive) {
    for (const cls of lexed.classTokens) {
      const parsed = parseTailwindToken(cls.token);
      if (parsed.base === "transition-all") {
        push(
          cls.line,
          "motion/transition-all",
          `Forbidden "${cls.token}". Use registered .motion-instant, .motion-micro, or .motion-spring-* utilities.`,
        );
        continue;
      }
      if (TW_LAYOUT_TRANSITION_RE.test(parsed.base)) {
        push(
          cls.line,
          "motion/layout-animation",
          `Layout-thrashing transition utility "${cls.token}". Animate compositor properties only.`,
        );
        continue;
      }
      if (TW_DURATION_RE.test(parsed.base)) {
        push(
          cls.line,
          "motion/raw-duration-utility",
          `Raw Tailwind duration utility "${cls.token}". Use registered .motion-* utilities.`,
        );
        continue;
      }
      if (TW_EASE_RE.test(parsed.base)) {
        push(
          cls.line,
          "motion/raw-ease-utility",
          `Raw Tailwind easing utility "${cls.token}". Use registered .motion-* utilities.`,
        );
        continue;
      }
      if (TW_DELAY_RE.test(parsed.base)) {
        push(
          cls.line,
          "motion/raw-delay-utility",
          `Raw Tailwind delay utility "${cls.token}". Use staggerDelay() or registered motion timings.`,
        );
        continue;
      }
      if (TW_ARBITRARY_SPACING_RE.test(parsed.unsignedBase)) {
        push(
          cls.line,
          "motion/arbitrary-spacing-bracket",
          `Arbitrary spacing bracket "${cls.token}". Use standard spacing scale tokens.`,
        );
      }
    }
  }

  // 6. Cross-Scope paths guard for exclusive attributes & JS exports
  const ownedScopes = resolveMatchedScopes(relPath, contract.scopes);
  if (ownedScopes.length > 0) {
    const ownedSet = new Set(ownedScopes);
    const foreignAttrs = new Map<string, string>();
    const foreignExports = new Map<string, string>();

    for (const [scopeName, scopeCfg] of Object.entries(contract.scopes)) {
      if (ownedSet.has(scopeName)) continue;
      for (const attr of scopeCfg.exclusiveAttributes) {
        foreignAttrs.set(attr, scopeName);
      }
      for (const exp of scopeCfg.exclusiveExports) {
        foreignExports.set(exp, scopeName);
      }
    }

    for (const attr of lexed.dataAttributes) {
      const owner = foreignAttrs.get(attr.name);
      if (owner) {
        push(
          attr.line,
          "motion/cross-scope-attribute",
          `Cross-Scope Motion Violation: "${attr.name}" belongs exclusively to scope "${owner}" and cannot be used inside "${ownedScopes.join(", ")}" path "${relPath}".`,
        );
      }
    }

    for (const [expName, owner] of foreignExports.entries()) {
      for (const line of findIdentifierLines(lexed.bareCode, expName)) {
        push(
          line,
          "motion/cross-scope-export",
          `Cross-Scope Motion Violation: "${expName}" belongs exclusively to scope "${owner}" and cannot be used inside "${ownedScopes.join(", ")}" path "${relPath}".`,
        );
      }
    }
  }

  return violations;
}
