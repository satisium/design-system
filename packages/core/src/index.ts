export {
  CANONICAL_CASCADE_LAYERS,
  CANONICAL_LAYER_DECLARATION,
  COLOR_SPEC_VERSION,
  CONTRACT_VERSION,
  RESERVED_HTML_ATTRIBUTES,
  SURFACE_SPEC_VERSION,
} from "./shared/constants.js";
export { isPlainObject, mergeConfigChain, resolveScopedConfig } from "./shared/merge.js";
export {
  DesignSystemError,
  type CompileResult,
  type ContractSidecarBase,
  type Diagnostic,
  type SocketName,
  type SurfaceConfig,
  type VirtualFileMap,
} from "./shared/types.js";
export { createVirtualFileMap, stableJsonStringify } from "./shared/virtual-fs.js";
export { compileSurface, DEFAULT_SURFACE_RADIUS } from "./surface/generate-surface.js";
export { tailwindV4ColorAdapter } from "./color/adapters/tailwind-v4.js";
export {
  compileColor,
  DEFAULT_COLOR_IGNORE_PATHS,
  type CompileColorOptions,
} from "./color/compile-color.js";
export {
  apcaContrast,
  clampOklchToSrgb,
  deriveActionStates,
  deriveNeutralScale,
  formatOklch,
  isInDisplayP3Gamut,
  isInSrgbGamut,
  linearSrgbToLinearP3,
  oklchToLinearSrgb,
  parseOklch,
  relativeLuminance,
  solveHighContrastLightness,
  wcagContrastRatio,
  type LinearRgb,
} from "./color/oklch.js";
export { COLOR_PACKS, resolveColorPacks, type SchemeTokenMap } from "./color/packs.js";
export {
  MINIMAL_STANDARD,
  NONE_STANDARD,
  resolveColorStandard,
  SHADCN_STANDARD,
  STANDARDS_REGISTRY,
} from "./color/standards/index.js";
export type {
  BuiltInColorStandard,
  ColorAdapter,
  ColorAdaptersConfig,
  ColorAliasRef,
  ColorConfig,
  ColorContractSidecar,
  ColorLeafValue,
  ColorModeStrategy,
  ColorPackName,
  ColorScheme,
  ColorScopeConfig,
  ColorScopeMode,
  ColorScopeSidecar,
  ColorTarget,
  ColorTokenValue,
  ContrastPairSpec,
  GamutFallbackMode,
  ModeDefinition,
  OklchColor,
  PartialColorConfig,
  ResolvedColorCell,
  ResolvedColorChain,
  ResolvedColorIR,
  ResolvedTokenEntry,
  StandardContract,
  TailwindV4ColorAdapterOptions,
} from "./color/types.js";
