import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, extname, isAbsolute, join, resolve } from "node:path";
import { brotliDecompressSync } from "node:zlib";
import { isPlainObject, type SocketName, type Woff2Decompressor } from "@satisium/design-core";
import { createJiti } from "jiti";
import { CliError } from "./errors.js";

export const SOCKET_ORDER: readonly SocketName[] = ["surface", "color", "type", "motion"] as const;

const CONFIG_EXTENSIONS = [".ts", ".mts", ".cts", ".mjs", ".cjs", ".js", ".json"] as const;
const FORBIDDEN_REMOTE_CODE_EXTS = new Set([".ts", ".mts", ".cts", ".js", ".mjs", ".cjs"]);

export type FetchLike = (input: string) => Promise<{
  readonly ok: boolean;
  readonly status: number;
  readonly headers: { get(name: string): string | null };
  text(): Promise<string>;
}>;

export type NamedPresetResolver = (
  socket: SocketName,
  presetName: string,
) => Promise<Record<string, unknown> | undefined> | Record<string, unknown> | undefined;

export interface LoadSocketChainOptions {
  readonly cwd: string;
  readonly offline?: boolean;
  readonly fetchImpl?: FetchLike;
  readonly presetResolver?: NamedPresetResolver;
}

export interface LoadedSocketConfig {
  readonly socket: SocketName;
  readonly entryPath: string;
  readonly chain: readonly Record<string, unknown>[];
  readonly watchedFiles: readonly string[];
  readonly fontBuffers?: ReadonlyMap<string, Uint8Array>;
}

export interface DiscoveredSocketEntry {
  readonly socket: SocketName;
  readonly entryPath: string;
}

/** Node `zlib.brotliDecompressSync` adapter matching `packages/core`'s `Woff2Decompressor`. */
export const nodeWoff2Decompressor: Woff2Decompressor = (compressed: Uint8Array): Uint8Array => {
  const out = brotliDecompressSync(compressed);
  return new Uint8Array(out.buffer, out.byteOffset, out.byteLength);
};

/** Discovers any present `design-system/{surface,color,type,motion}.config.*` files. */
export function discoverSocketConfigs(cwd: string): DiscoveredSocketEntry[] {
  const dsDir = join(resolve(cwd), "design-system");
  if (!existsSync(dsDir)) {
    return [];
  }

  const found: DiscoveredSocketEntry[] = [];
  for (const socket of SOCKET_ORDER) {
    for (const ext of CONFIG_EXTENSIONS) {
      const candidate = join(dsDir, `${socket}.config${ext}`);
      if (existsSync(candidate) && statSync(candidate).isFile()) {
        found.push({ socket, entryPath: candidate });
        break;
      }
    }
  }
  return found;
}

function isRemoteUrl(specifier: string): boolean {
  return /^https?:\/\//i.test(specifier);
}

function assertSafeRemoteJsonUrl(specifier: string, offline: boolean): URL {
  let url: URL;
  try {
    url = new URL(specifier);
  } catch {
    throw new CliError(2, "INVALID_REMOTE_EXTENDS", `Invalid remote extends URL "${specifier}".`);
  }

  if (url.protocol !== "https:") {
    throw new CliError(
      2,
      "UNSAFE_REMOTE_EXTENDS",
      `Remote extends "${specifier}" must use https:// (insecure ${url.protocol} is forbidden).`,
    );
  }

  const ext = extname(url.pathname).toLowerCase();
  if (FORBIDDEN_REMOTE_CODE_EXTS.has(ext)) {
    throw new CliError(
      2,
      "REMOTE_CODE_EXECUTION_FORBIDDEN",
      `Remote extends "${specifier}" points to executable code (${ext}). Remote extends permits static JSON over https:// only.`,
    );
  }

  if (offline) {
    throw new CliError(
      2,
      "OFFLINE_REMOTE_EXTENDS",
      `Cannot fetch remote extends "${specifier}" while --offline is enabled.`,
    );
  }

  return url;
}

function resolveLocalExtendsPath(fromFile: string, specifier: string): string {
  const baseDir = dirname(fromFile);
  const rawTarget = isAbsolute(specifier) ? specifier : resolve(baseDir, specifier);

  if (existsSync(rawTarget) && statSync(rawTarget).isFile()) {
    return rawTarget;
  }

  if (extname(rawTarget) === "") {
    for (const ext of CONFIG_EXTENSIONS) {
      const withExt = `${rawTarget}${ext}`;
      if (existsSync(withExt) && statSync(withExt).isFile()) {
        return withExt;
      }
    }
  }

  throw new CliError(
    2,
    "MISSING_EXTENDS",
    `Cannot resolve local extends "${specifier}" referenced from "${fromFile}".`,
    fromFile,
  );
}

async function loadLocalConfigObject(filePath: string): Promise<Record<string, unknown>> {
  if (!existsSync(filePath) || !statSync(filePath).isFile()) {
    throw new CliError(2, "MISSING_CONFIG_FILE", `Config file not found: "${filePath}".`, filePath);
  }

  if (extname(filePath).toLowerCase() === ".json") {
    let parsed: unknown;
    try {
      parsed = JSON.parse(readFileSync(filePath, "utf8"));
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new CliError(
        2,
        "INVALID_JSON_CONFIG",
        `Invalid JSON in "${filePath}": ${msg}`,
        filePath,
      );
    }
    if (!isPlainObject(parsed)) {
      throw new CliError(
        2,
        "INVALID_CONFIG_EXPORT",
        `Config file "${filePath}" must export a plain JSON object.`,
        filePath,
      );
    }
    return parsed;
  }

  // Fresh jiti instance with caches disabled so `dev` mode always picks up live edits across CJS & ESM repos
  const jiti = createJiti(filePath, {
    fsCache: false,
    moduleCache: false,
    interopDefault: true,
    extensions: [".ts", ".mts", ".cts", ".mjs", ".cjs", ".js", ".json"],
  });

  let loaded: unknown;
  try {
    loaded = await jiti.import(filePath, { default: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new CliError(
      1,
      "CONFIG_LOAD_FAILED",
      `Failed to load config "${filePath}": ${msg}`,
      filePath,
    );
  }

  if (!isPlainObject(loaded)) {
    throw new CliError(
      2,
      "INVALID_CONFIG_EXPORT",
      `Config file "${filePath}" must default-export a plain configuration object.`,
      filePath,
    );
  }
  return loaded;
}

async function loadRemoteJsonConfig(
  specifier: string,
  offline: boolean,
  fetchImpl: FetchLike,
): Promise<Record<string, unknown>> {
  const url = assertSafeRemoteJsonUrl(specifier, offline);

  let response: Awaited<ReturnType<FetchLike>>;
  try {
    response = await fetchImpl(url.toString());
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new CliError(
      1,
      "REMOTE_EXTENDS_FETCH_FAILED",
      `Failed to fetch remote extends "${specifier}": ${msg}`,
    );
  }

  if (!response.ok) {
    throw new CliError(
      1,
      "REMOTE_EXTENDS_HTTP_ERROR",
      `Remote extends "${specifier}" returned HTTP ${response.status}.`,
    );
  }

  const contentType = (response.headers.get("content-type") ?? "").toLowerCase();
  if (
    contentType.includes("javascript") ||
    contentType.includes("typescript") ||
    contentType.includes("ecmascript")
  ) {
    throw new CliError(
      2,
      "REMOTE_CODE_EXECUTION_FORBIDDEN",
      `Remote extends "${specifier}" returned executable script Content-Type "${contentType}". Static JSON only.`,
    );
  }

  const rawText = await response.text();
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new CliError(
      2,
      "REMOTE_INVALID_JSON",
      `Remote extends "${specifier}" did not return valid static JSON.`,
    );
  }

  if (!isPlainObject(parsed)) {
    throw new CliError(
      2,
      "REMOTE_INVALID_JSON",
      `Remote extends "${specifier}" must return a JSON object.`,
    );
  }
  return parsed;
}

function collectLocalFontBuffers(
  chain: readonly Record<string, unknown>[],
  cwd: string,
  entryPath: string,
  watched: Set<string>,
): Map<string, Uint8Array> {
  const buffers = new Map<string, Uint8Array>();
  const configDir = dirname(entryPath);

  for (const layer of chain) {
    const fonts = layer["fonts"];
    if (!isPlainObject(fonts)) continue;
    for (const slot of Object.values(fonts)) {
      if (!isPlainObject(slot) || !Array.isArray(slot["files"])) continue;
      for (const fileEntry of slot["files"]) {
        if (!isPlainObject(fileEntry) || typeof fileEntry["src"] !== "string") continue;
        const src = fileEntry["src"];
        if (/^(?:https?:\/\/|data:)/i.test(src)) continue;

        const trimmed = src.replace(/^\/+/, "");
        const candidates = [
          join(cwd, "public", trimmed),
          join(cwd, trimmed),
          resolve(configDir, src),
        ];

        for (const cand of candidates) {
          if (existsSync(cand) && statSync(cand).isFile()) {
            const raw = readFileSync(cand);
            buffers.set(src, new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength));
            watched.add(cand);
            break;
          }
        }
      }
    }
  }

  return buffers;
}

/**
 * Loads a single socket config file (`color`, `type`, `motion`, or `surface`) via pure-JS `jiti`,
 * recursively resolving `preset` and `extends` (`[preset?, ...ancestors, local]`), validating
 * cycles and remote JSON-only security, and loading local `.woff2` buffers for `type`.
 */
export async function loadSocketConfigChain(
  socket: SocketName,
  entryPath: string,
  options: LoadSocketChainOptions,
): Promise<LoadedSocketConfig> {
  const cwd = resolve(options.cwd);
  const absEntry = resolve(entryPath);
  const offline = options.offline === true;
  const fetchImpl: FetchLike =
    options.fetchImpl ??
    ((input: string) =>
      globalThis.fetch(input) as Promise<{
        readonly ok: boolean;
        readonly status: number;
        readonly headers: { get(name: string): string | null };
        text(): Promise<string>;
      }>);

  const watched = new Set<string>();
  const activeStack = new Set<string>();

  const resolveNode = async (
    nodeKey: string,
    rawObj: Record<string, unknown>,
    localFilePath: string | null,
  ): Promise<Record<string, unknown>[]> => {
    if (activeStack.has(nodeKey)) {
      throw new CliError(
        2,
        "EXTENDS_CYCLE",
        `Circular extends chain detected involving "${nodeKey}".`,
        localFilePath ?? nodeKey,
      );
    }

    activeStack.add(nodeKey);
    const layers: Record<string, unknown>[] = [];

    try {
      // 1. Optional preset base layer
      const rawPreset = rawObj["preset"];
      if (typeof rawPreset === "string" && rawPreset.trim().length > 0) {
        if (isRemoteUrl(rawPreset)) {
          const presetObj = await loadRemoteJsonConfig(rawPreset, offline, fetchImpl);
          layers.push(...(await resolveNode(rawPreset, presetObj, null)));
        } else if (
          rawPreset.startsWith(".") ||
          rawPreset.startsWith("/") ||
          rawPreset.endsWith(".json")
        ) {
          if (localFilePath) {
            const presetPath = resolveLocalExtendsPath(localFilePath, rawPreset);
            watched.add(presetPath);
            const presetObj = await loadLocalConfigObject(presetPath);
            layers.push(...(await resolveNode(presetPath, presetObj, presetPath)));
          }
        } else if (options.presetResolver) {
          const resolvedPreset = await options.presetResolver(socket, rawPreset);
          if (resolvedPreset) {
            layers.push(resolvedPreset);
          }
        }
      }

      // 2. Recursive extends chain (single string or ordered string array)
      const rawExtends = rawObj["extends"];
      const extendsList: string[] =
        typeof rawExtends === "string"
          ? [rawExtends]
          : Array.isArray(rawExtends)
            ? rawExtends.filter((x): x is string => typeof x === "string")
            : [];

      for (const spec of extendsList) {
        if (isRemoteUrl(spec)) {
          const remoteObj = await loadRemoteJsonConfig(spec, offline, fetchImpl);
          layers.push(...(await resolveNode(spec, remoteObj, null)));
        } else {
          if (!localFilePath) {
            throw new CliError(
              2,
              "REMOTE_LOCAL_EXTENDS_FORBIDDEN",
              `Remote JSON config "${nodeKey}" cannot extend relative local path "${spec}".`,
            );
          }
          const resolvedLocal = resolveLocalExtendsPath(localFilePath, spec);
          watched.add(resolvedLocal);
          const localObj = await loadLocalConfigObject(resolvedLocal);
          layers.push(...(await resolveNode(resolvedLocal, localObj, resolvedLocal)));
        }
      }

      // Strip `extends` from emitted plain layer so compilers receive pure config layers
      const cleanLayer: Record<string, unknown> = { ...rawObj };
      delete cleanLayer["extends"];
      layers.push(cleanLayer);

      return layers;
    } finally {
      activeStack.delete(nodeKey);
    }
  };

  watched.add(absEntry);
  const rootObj = await loadLocalConfigObject(absEntry);
  const chain = await resolveNode(absEntry, rootObj, absEntry);

  const fontBuffers =
    socket === "type" ? collectLocalFontBuffers(chain, cwd, absEntry, watched) : undefined;

  return {
    socket,
    entryPath: absEntry,
    chain,
    watchedFiles: Array.from(watched).sort(),
    ...(fontBuffers ? { fontBuffers } : {}),
  };
}
