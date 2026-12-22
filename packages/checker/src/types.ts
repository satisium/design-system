export type CheckerSocket = "color" | "type" | "motion" | "surface" | "guard";
export type IgnoreSocket = "color" | "type" | "motion" | "surface";
export type FileKind = "css" | "script" | "markup" | "unknown";
export type ViolationSeverity = "error" | "warning";
export type CheckerProfile = "correctness" | "taste";

export const DEFAULT_CHECKER_PROFILE: CheckerProfile = "correctness";

/**
 * Explicit profile assignment for all 43 non-guard checker rules.
 * `correctness` runs by default; `taste` runs `correctness` + `taste`.
 */
export const RULE_PROFILES: Readonly<Record<string, CheckerProfile>> = {
  // Color — correctness (8)
  "color/layer-order": "correctness",
  "color/raw-literal": "correctness",
  "color/raw-inline-style": "correctness",
  "color/unregistered-palette": "correctness",
  "color/arbitrary-bracket": "correctness",
  "color/bare-black-white": "correctness",
  "color/manual-dark-override": "correctness",
  "color/cross-scope-token": "correctness",
  // Color — taste (3)
  "color/no-brand-on-generic-ui": "taste",
  "color/no-foreground-cta-swap": "taste",
  "color/no-equal-luminance-nest": "taste",

  // Type — correctness (9)
  "type/layer-order": "correctness",
  "type/raw-css-property": "correctness",
  "type/raw-inline-style": "correctness",
  "type/tailwind-size-utility": "correctness",
  "type/arbitrary-size-bracket": "correctness",
  "type/tailwind-leading-utility": "correctness",
  "type/tailwind-tracking-utility": "correctness",
  "type/tailwind-font-override": "correctness",
  "type/cross-scope-role": "correctness",

  // Motion — correctness (11)
  "motion/layer-order": "correctness",
  "motion/transition-all": "correctness",
  "motion/layout-animation": "correctness",
  "motion/nuclear-reduced-motion": "correctness",
  "motion/inline-magic-spring": "correctness",
  "motion/require-motion-config": "correctness",
  "motion/raw-duration-utility": "correctness",
  "motion/raw-ease-utility": "correctness",
  "motion/raw-delay-utility": "correctness",
  "motion/cross-scope-attribute": "correctness",
  "motion/cross-scope-export": "correctness",
  // Motion — taste (1)
  "motion/arbitrary-spacing-bracket": "taste",

  // Surface — correctness (8)
  "surface/no-raw-select": "correctness",
  "surface/no-raw-z-index": "correctness",
  "surface/dead-box-shadow": "correctness",
  "surface/manual-dark-drop-shadow": "correctness",
  "surface/raw-drop-shadow": "correctness",
  "surface/arbitrary-z-index": "correctness",
  "surface/raw-backdrop-blur": "correctness",
  "surface/arbitrary-bracket": "correctness",
  // Surface — taste (3)
  "surface/no-pill-on-ui-primitives": "taste",
  "surface/no-arbitrary-layout-brackets": "taste",
  "surface/border-policy": "taste",
};

export function getRuleProfile(rule: string): CheckerProfile {
  return RULE_PROFILES[rule] ?? "correctness";
}

export interface IgnoreDirective {
  readonly socket: IgnoreSocket;
  readonly line: number;
  readonly reason: string;
}

export interface CssLayerStatement {
  readonly layers: readonly string[];
  readonly line: number;
}

export interface CssDeclarationToken {
  readonly property: string;
  readonly value: string;
  readonly line: number;
  readonly important: boolean;
  readonly inKeyframes: boolean;
  readonly inReducedMotion: boolean;
}

export interface ClassToken {
  readonly token: string;
  readonly line: number;
}

export interface ClassGroup {
  readonly tokens: readonly ClassToken[];
  readonly line: number;
  readonly jsxTag?: string;
}

export interface MotionConfigUsage {
  readonly line: number;
  readonly hasReducedMotionUser: boolean;
  readonly isExplicitInvalid: boolean;
}

export interface InlineStyleToken {
  readonly property: string;
  readonly value: string;
  readonly line: number;
}

export interface DataAttributeToken {
  readonly name: string;
  readonly value: string | null;
  readonly line: number;
}

export interface CssVarRefToken {
  readonly name: string;
  readonly line: number;
}

export interface InlineSpringToken {
  readonly snippet: string;
  readonly line: number;
}

export interface IdentifierOccurrence {
  readonly name: string;
  readonly line: number;
}

export interface LexedFile {
  readonly filePath: string;
  readonly kind: FileKind;
  readonly cssLayers: readonly CssLayerStatement[];
  readonly cssDeclarations: readonly CssDeclarationToken[];
  readonly classTokens: readonly ClassToken[];
  readonly classGroups: readonly ClassGroup[];
  readonly rawSelectLines: readonly number[];
  readonly motionConfigs: readonly MotionConfigUsage[];
  readonly inlineStyles: readonly InlineStyleToken[];
  readonly dataAttributes: readonly DataAttributeToken[];
  readonly cssVarRefs: readonly CssVarRefToken[];
  readonly inlineSprings: readonly InlineSpringToken[];
  readonly ignoreDirectives: readonly IgnoreDirective[];
  /**
   * Source with comments, string literals, GLSL shaders, and `<style>` bodies replaced
   * by whitespace (preserving newlines) for zero-false-positive identifier checks.
   */
  readonly bareCode: string;
}

export interface Violation {
  readonly filePath: string;
  readonly line: number;
  readonly column: number;
  readonly endLine: number;
  readonly socket: CheckerSocket;
  readonly rule: string;
  readonly profile: CheckerProfile;
  readonly severity: ViolationSeverity;
  readonly message: string;
  readonly suggestion?: string;
}
