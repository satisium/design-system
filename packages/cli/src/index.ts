export const CLI_PACKAGE_STATUS = "host-loader-ready" as const;

export { atomicWriteFile } from "./lib/atomic-write.js";
export {
  discoverSocketConfigs,
  loadSocketConfigChain,
  nodeWoff2Decompressor,
  SOCKET_ORDER,
  type DiscoveredSocketEntry,
  type FetchLike,
  type LoadedSocketConfig,
  type LoadSocketChainOptions,
  type NamedPresetResolver,
} from "./lib/config-loader.js";
export { CliError, type CliExitCode } from "./lib/errors.js";
export { redactSecrets } from "./lib/redact.js";
