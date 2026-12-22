import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  compileColor,
  compileMotion,
  compileSurfaceV2,
  compileType,
  type ResolvedColorChain,
  type ResolvedMotionChain,
  type ResolvedTypeChain,
  type SurfaceV2Config,
  type VirtualFileMap,
} from "@satisium/design-core";
import { discoverSocketConfigs, loadSocketConfigChain, nodeWoff2Decompressor } from "satisium";

export const PRESETS_PACKAGE_STATUS = "ready-s2" as const;

export const PRESET_NAMES = ["neutral", "editorial"] as const;
export type PresetName = (typeof PRESET_NAMES)[number];

const PRESETS_PACKAGE_ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));

/** Returns the absolute directory containing `design-system/*.config.ts` for a built-in MIT preset. */
export function getPresetDir(name: PresetName): string {
  return resolve(PRESETS_PACKAGE_ROOT, name);
}

/** Loads the 4 declarative socket config objects for a built-in MIT preset via `packages/cli`'s Host Loader. */
export async function loadPresetConfigs(name: PresetName): Promise<{
  readonly surface: Record<string, unknown>;
  readonly color: Record<string, unknown>;
  readonly type: Record<string, unknown>;
  readonly motion: Record<string, unknown>;
}> {
  const dir = getPresetDir(name);
  const discovered = discoverSocketConfigs(dir);
  const bySocket = new Map(discovered.map((d) => [d.socket, d.entryPath]));

  const loadOne = async (socket: "surface" | "color" | "type" | "motion") => {
    const entryPath = bySocket.get(socket);
    if (!entryPath) {
      throw new Error(`Preset "${name}" is missing design-system/${socket}.config.ts`);
    }
    const loaded = await loadSocketConfigChain(socket, entryPath, { cwd: dir });
    return loaded.chain[loaded.chain.length - 1]!;
  };

  return {
    surface: await loadOne("surface"),
    color: await loadOne("color"),
    type: await loadOne("type"),
    motion: await loadOne("motion"),
  };
}

/** Compiles a built-in MIT preset into a deterministic VirtualFileMap (`styles/*`) via `packages/cli` + `packages/core`. */
export async function compilePresetFiles(name: PresetName): Promise<VirtualFileMap> {
  const dir = getPresetDir(name);
  const discovered = discoverSocketConfigs(dir);
  const out: Record<string, string> = {};

  for (const entry of discovered) {
    const loaded = await loadSocketConfigChain(entry.socket, entry.entryPath, { cwd: dir });
    const compiled =
      entry.socket === "surface"
        ? compileSurfaceV2(loaded.chain[loaded.chain.length - 1] as SurfaceV2Config | undefined)
        : entry.socket === "color"
          ? compileColor(loaded.chain as ResolvedColorChain)
          : entry.socket === "type"
            ? compileType(
                loaded.chain as ResolvedTypeChain,
                loaded.fontBuffers,
                nodeWoff2Decompressor,
              )
            : compileMotion(loaded.chain as ResolvedMotionChain);

    Object.assign(out, compiled.files);
  }

  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
}
