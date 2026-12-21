export type CheckerSocket = "color" | "type" | "motion" | "surface" | "guard";
export type IgnoreSocket = "color" | "type" | "motion" | "surface";
export type FileKind = "css" | "script" | "markup" | "unknown";
export type ViolationSeverity = "error" | "warning";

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
  readonly socket: CheckerSocket;
  readonly rule: string;
  readonly severity: ViolationSeverity;
  readonly message: string;
}
