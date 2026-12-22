import type { ContractSidecarBase, VirtualFileMap } from "../shared/types.js";

export type TypeScopeMode = "selectors" | "scope";
export type TypeTarget = "react" | "vue" | "svelte" | "astro" | "solid" | "html";
export type FluidUnit = "svi" | "cqi";
export type FallbackBaseName = "arial" | "times-new-roman" | "courier-new";
export type FontDisplayMode = "auto" | "block" | "swap" | "fallback" | "optional";
export type TextWrapMode = "wrap" | "nowrap" | "balance" | "pretty" | "stable";
export type TextTransformMode = "none" | "uppercase" | "lowercase" | "capitalize";

export type Woff2Decompressor = (compressed: Uint8Array) => Uint8Array;

export interface ParsedFontMetrics {
  readonly unitsPerEm: number;
  readonly ascent: number;
  readonly descent: number;
  readonly lineGap: number;
  readonly xAvgCharWidth: number;
}

export interface CalibratedFallbackMetrics {
  readonly baseline: FallbackBaseName;
  readonly localName: string;
  readonly sizeAdjust: number;
  readonly ascentOverride: number;
  readonly descentOverride: number;
  readonly lineGapOverride: number;
}

export interface FontFileEntry {
  readonly src: string;
  readonly weight?: string | number;
  readonly style?: "normal" | "italic" | "oblique";
  readonly display?: FontDisplayMode;
  readonly preload?: boolean;
}

export interface SelfHostedFontSlot {
  readonly family: string;
  readonly files: readonly FontFileEntry[];
  readonly fallbackBase?: FallbackBaseName;
  readonly preload?: boolean;
  readonly fontBaseUrl?: string;
  readonly display?: FontDisplayMode;
  readonly metrics?: ParsedFontMetrics;
  readonly fallback: string;
}

export interface HostVarFontSlot {
  readonly hostVar: string;
  readonly fallback: string;
  readonly family?: string;
}

export interface ExternalFontSlot {
  readonly family: string;
  readonly external: true;
  readonly fallback: string;
}

export type FontSlotConfig = SelfHostedFontSlot | HostVarFontSlot | ExternalFontSlot;

export interface FluidSizeSpec {
  readonly min: number;
  readonly max: number;
  readonly unit?: FluidUnit;
}

export type TypeSizeSpec = number | FluidSizeSpec;

export interface TypeTagStyleConfig {
  readonly font?: string;
  readonly size?: TypeSizeSpec;
  readonly leading?: number;
  readonly weight?: number | string;
  readonly style?: string;
  readonly stretch?: string;
  readonly opticalSizing?: string;
  readonly numeric?: string;
  readonly features?: string;
  readonly tracking?: string;
  readonly transform?: TextTransformMode;
  readonly decoration?: string;
  readonly wrap?: TextWrapMode;
  readonly trim?: boolean;
  readonly iosZoomSafe?: boolean;
}

export interface TypeRoleStyleConfig {
  readonly font: string;
  readonly size: TypeSizeSpec;
  readonly leading: number;
  readonly weight?: number | string;
  readonly style?: string;
  readonly stretch?: string;
  readonly opticalSizing?: string;
  readonly numeric?: string;
  readonly features?: string;
  readonly tracking?: string;
  readonly transform?: TextTransformMode;
  readonly decoration?: string;
  readonly wrap?: TextWrapMode;
  readonly trim?: boolean;
}

export interface TypeScopeConfig {
  readonly paths?: readonly string[];
  readonly tags?: Readonly<Record<string, Partial<TypeTagStyleConfig>>>;
  readonly roles?: Readonly<Record<string, Partial<TypeRoleStyleConfig>>>;
  readonly exclusiveRoles?: Readonly<Record<string, TypeRoleStyleConfig>>;
}

export interface TailwindV4TypeAdapterOptions {
  readonly enabled: boolean;
}

export interface TypeAdaptersConfig {
  readonly tailwindV4?: boolean | TailwindV4TypeAdapterOptions;
}

export interface TypesetHeadingScaleEntry {
  readonly size?: number;
  readonly leading?: number;
  readonly weight?: number;
  readonly tracking?: string;
  readonly textWrap?: string;
  readonly muted?: boolean;
  readonly marginTop?: string;
  readonly marginBottom?: string;
  readonly paddingBottom?: string;
}

export interface TypesetConfig {
  readonly selector?: string;
  readonly fonts?: {
    readonly body?: string;
    readonly heading?: string;
    readonly mono?: string;
  };
  readonly scale?: {
    readonly body?: { readonly size?: number; readonly leading?: number };
    readonly h1?: TypesetHeadingScaleEntry;
    readonly h2?: TypesetHeadingScaleEntry;
    readonly h3?: TypesetHeadingScaleEntry;
    readonly h4?: TypesetHeadingScaleEntry;
    readonly h5?: TypesetHeadingScaleEntry;
    readonly h6?: TypesetHeadingScaleEntry;
  };
  readonly rhythm?: {
    readonly paragraphGap?: string;
    readonly listGap?: string;
    readonly listItemGap?: string;
    readonly listIndent?: string;
    readonly hrGap?: string;
    readonly scrollMarginTop?: string;
  };
  readonly blockquote?: {
    readonly italic?: boolean;
    readonly markerWidth?: string;
    readonly paddingLeft?: string;
    readonly marginTop?: string;
  };
  readonly code?: {
    readonly inlineScale?: string;
    readonly inlineRadius?: string;
    readonly blockSize?: number;
    readonly blockLeading?: number;
    readonly blockRadius?: string;
    readonly blockPadding?: string;
  };
  readonly links?: { readonly underlineOffset?: string };
  readonly table?: {
    readonly fontSize?: number;
    readonly padding?: string;
    readonly outerRadius?: string;
    readonly innerRadius?: string;
    readonly cellPadding?: string;
    readonly headerPadding?: string;
    readonly cellLeading?: number;
  };
}

export interface TypeByolLicense {
  readonly family: string;
  readonly provider: string;
  readonly licenseRequired: true;
  readonly notes?: string;
}

export interface TypeConfig {
  readonly preset?: string;
  readonly extends?: string | readonly string[];
  readonly target?: TypeTarget;
  readonly scopeMode?: TypeScopeMode;
  readonly baseScope?: string;
  readonly quarantine?: readonly string[];
  readonly fluidRangePx?: readonly [minPx: number, maxPx: number];
  readonly leadingMinNonLatin?: number;
  readonly adapters?: TypeAdaptersConfig;
  readonly fonts: Readonly<Record<string, FontSlotConfig>>;
  readonly tags: Readonly<Record<string, TypeTagStyleConfig>>;
  readonly roles: Readonly<Record<string, TypeRoleStyleConfig>>;
  readonly scopes?: Readonly<Record<string, TypeScopeConfig>>;
  readonly typeset?: TypesetConfig;
  readonly byolLicense?: TypeByolLicense;
  readonly ignorePaths?: readonly string[];
}

export type PartialTypeConfig = Partial<TypeConfig>;
export type ResolvedTypeChain = ReadonlyArray<PartialTypeConfig | null | undefined>;

export interface TypePreloadEntry {
  readonly href: string;
  readonly as: "font";
  readonly type: "font/woff2";
  readonly crossorigin: "anonymous";
}

export interface TypeScopeSidecar {
  readonly paths: readonly string[];
  readonly exclusiveRoles: readonly string[];
}

export interface TypeContractSidecar extends ContractSidecarBase {
  readonly socket: "type";
  readonly specVersion: "1.9";
  readonly quarantine: readonly string[];
  readonly tailwindV4Enabled: boolean;
  readonly sharedRoles: readonly string[];
  readonly scopes: Readonly<Record<string, TypeScopeSidecar>>;
  readonly byolLicense?: TypeByolLicense;
  readonly ignorePaths: readonly string[];
}

export interface ResolvedFontFaceIR {
  readonly slot: string;
  readonly family: string;
  readonly src: string;
  readonly weight: string;
  readonly style: string;
  readonly display: FontDisplayMode;
  readonly fallbackFamily?: string;
  readonly calibration?: CalibratedFallbackMetrics;
}

export interface ResolvedTypeIR {
  readonly specVersion: "1.9";
  readonly presetName: string;
  readonly scopeMode: TypeScopeMode;
  readonly baseScope: string;
  readonly quarantine: readonly string[];
  readonly fluidRangePx: readonly [number, number];
  readonly leadingMinNonLatin: number;
  readonly fontSlotOrder: readonly string[];
  readonly fontStacks: Readonly<Record<string, string>>;
  readonly fontDescriptions: Readonly<Record<string, string>>;
  readonly fontFaces: readonly ResolvedFontFaceIR[];
  readonly preloads: readonly TypePreloadEntry[];
  readonly scopeOrder: readonly string[];
  readonly scopePaths: Readonly<Record<string, readonly string[]>>;
  readonly sharedRoleOrder: readonly string[];
  readonly exclusiveRolesByScope: Readonly<Record<string, readonly string[]>>;
  readonly tailwindV4Enabled: boolean;
  readonly byolLicense?: TypeByolLicense;
  readonly ignorePaths: readonly string[];
}

export type TypeAdapter<TOpts = unknown> = (ir: ResolvedTypeIR, options: TOpts) => VirtualFileMap;
