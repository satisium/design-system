export const CLI_PACKAGE_STATUS = "ready-s5-init" as const;

export {
  resolveOutputRoot,
  runBuildCommand,
  type BuildCommandOptions,
  type BuildCommandResult,
  type BuildFileStatus,
} from "./commands/ds/build.js";
export {
  DEV_DEBOUNCE_MS,
  isGeneratedArtifactPath,
  startDevWatcher,
  type DevCommandOptions,
  type DevWatcherHandle,
} from "./commands/ds/dev.js";
export {
  isStubPlatformCommand,
  PLATFORM_COMMANDS_STATUS,
  runInitCommand,
  runStubPlatformCommand,
  STUB_PLATFORM_COMMANDS,
  type InitCommandOptions,
  type InitCommandResult,
  type StubPlatformCommand,
} from "./commands/platform/index.js";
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
