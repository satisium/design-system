export const REGISTRY_PACKAGE_STATUS = "ready-s2" as const;

export {
  buildStaticRegistry,
  DEFAULT_REGISTRY_DIST_DIR,
  REDIRECTS_CONTENT,
  ROBOTS_TXT_CONTENT,
  SOURCE_HEADERS_PATH,
  type BuildRegistryResult,
} from "./build-registry.js";
export {
  DS_ITEM_ORDER,
  FLAT_ITEM_NAME_RE,
  REGISTRY_HOMEPAGE,
  REGISTRY_ITEM_SCHEMA_URL,
  REGISTRY_NAME,
  REGISTRY_SCHEMA_URL,
  resolveSplitTarget,
  serializeDsRegistry,
  serializeFilesFromMap,
  type DsRegistryItemName,
  type RegistryFileDescriptor,
  type RegistryFileWithContent,
  type RegistryIndexDocument,
  type RegistryIndexItem,
  type RegistryItemDocument,
  type SerializedDsRegistry,
} from "./serialize.js";
export { validateStaticRegistry, type RegistryValidationReport } from "./validate-registry.js";
