import type { ContractSidecarBase, VirtualFileMap } from "../shared/types.js";

export type ColorScheme = "light" | "dark";
export type ColorScopeMode = "selectors" | "scope";
export type ColorModeStrategy = "class" | "media" | "auto";
export type ColorTarget = "react" | "vue" | "svelte" | "astro" | "solid" | "html";
export type BuiltInColorStandard = "shadcn" | "minimal" | "none";
export type ColorPackName = "status" | "charts" | "sidebar" | "scrim";
export type GamutFallbackMode = "none" | "srgb";

export interface OklchColor {
  readonly l: number;
  readonly c: number;
  readonly h: number;
  readonly alpha: number;
}

export interface ColorAliasRef {
  readonly alias: string;
}

export type ColorLeafValue = string | ColorAliasRef;
export type ColorTokenValue = ColorAliasRef | Readonly<Record<string, ColorLeafValue>>;

export interface ModeDefinition {
  readonly scheme: ColorScheme;
  readonly default?: boolean;
  readonly extendsMode?: string;
  readonly invertTo?: string;
  readonly prefersColorScheme?: ColorScheme;
}

export type ContrastPairSpec = readonly [fg: string, bg: string, minWcag?: number];

export interface StandardContract {
  readonly name: string;
  readonly requiredTokens: readonly string[];
  readonly contrastPairs?: readonly ContrastPairSpec[];
}

export interface TailwindV4ColorAdapterOptions {
  readonly enabled: boolean;
  readonly lockPalette?: boolean;
  readonly allowBlackWhiteScrims?: boolean;
}

export interface ColorAdaptersConfig {
  readonly tailwindV4?: TailwindV4ColorAdapterOptions;
}

export interface ColorScopeConfig {
  readonly paths?: readonly string[];
  readonly tokens?: Readonly<Record<string, ColorTokenValue>>;
  readonly exclusiveTokens?: Readonly<Record<string, ColorTokenValue>>;
}

export interface ColorConfig {
  readonly preset?: string;
  readonly extends?: string | readonly string[];
  readonly standard?: BuiltInColorStandard | StandardContract;
  readonly target?: ColorTarget;
  readonly scopeMode?: ColorScopeMode;
  readonly modeStrategy?: ColorModeStrategy;
  readonly baseScope?: string;
  readonly packs?: readonly ColorPackName[];
  readonly gamutFallback?: GamutFallbackMode;
  readonly adapters?: ColorAdaptersConfig;
  readonly modes: Readonly<Record<string, ModeDefinition>>;
  readonly tokens: Readonly<Record<string, ColorTokenValue>>;
  readonly scopes?: Readonly<Record<string, ColorScopeConfig>>;
  readonly ignorePaths?: readonly string[];
}

export type PartialColorConfig = Partial<ColorConfig>;

export type ResolvedColorChain = ReadonlyArray<PartialColorConfig | undefined | null>;

export interface ResolvedTokenEntry {
  /** Symbolic CSS expression (`oklch(...)` or `var(--alias)`). */
  readonly cssValue: string;
  /** Concrete post-alias OKLCH color used for diagnostics and `@layer color.safety`. */
  readonly resolved: OklchColor;
  /** Original alias target if this token is an alias. */
  readonly aliasOf?: string;
}

export interface ResolvedColorCell {
  readonly scope: string;
  readonly mode: string;
  readonly scheme: ColorScheme;
  readonly tokens: Readonly<Record<string, ResolvedTokenEntry>>;
  readonly exclusiveTokens: Readonly<Record<string, ResolvedTokenEntry>>;
}

export interface ResolvedColorIR {
  readonly specVersion: "1.6";
  readonly presetName: string;
  readonly standardName: string;
  readonly scopeMode: ColorScopeMode;
  readonly modeStrategy: ColorModeStrategy;
  readonly baseScope: string;
  readonly defaultMode: string;
  readonly modeOrder: readonly string[];
  readonly modes: Readonly<Record<string, ModeDefinition>>;
  readonly scopeOrder: readonly string[];
  readonly scopePaths: Readonly<Record<string, readonly string[]>>;
  readonly sharedTokens: readonly string[];
  readonly exclusiveTokensByScope: Readonly<Record<string, readonly string[]>>;
  readonly invertEnabled: boolean;
  readonly cells: Readonly<Record<string, Readonly<Record<string, ResolvedColorCell>>>>;
  readonly adapters: ColorAdaptersConfig;
  readonly ignorePaths: readonly string[];
}

export interface ColorScopeSidecar {
  readonly paths: readonly string[];
  readonly exclusiveTokens: readonly string[];
}

export interface ColorContractSidecar extends ContractSidecarBase {
  readonly socket: "color";
  readonly specVersion: "1.6";
  readonly standard: string;
  readonly modes: readonly string[];
  readonly invertEnabled: boolean;
  readonly tailwindV4Enabled: boolean;
  readonly allowBlackWhiteScrims: boolean;
  readonly scopes: Readonly<Record<string, ColorScopeSidecar>>;
  readonly ignorePaths: readonly string[];
}

export type ColorAdapter<TOpts = unknown> = (ir: ResolvedColorIR, options: TOpts) => VirtualFileMap;
