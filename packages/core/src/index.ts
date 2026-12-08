export {
  CANONICAL_CASCADE_LAYERS,
  CANONICAL_LAYER_DECLARATION,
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
