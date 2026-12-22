import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { REGISTRY_HOMEPAGE } from "@satisium/design-checker";
import { DS_ITEM_ORDER, serializeDsRegistry } from "./serialize.js";

const PACKAGE_ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));

export const DEFAULT_REGISTRY_DIST_DIR = join(PACKAGE_ROOT, "dist");
export const SOURCE_HEADERS_PATH = join(PACKAGE_ROOT, "public", "_headers");
export const ROBOTS_TXT_CONTENT = "User-agent: *\nDisallow: /\n";
export const REDIRECTS_CONTENT = `/ ${REGISTRY_HOMEPAGE} 302\n`;

export interface BuildRegistryResult {
  readonly distDir: string;
  readonly emittedFiles: readonly string[];
}

/**
 * Emits the complete Stage 1 Gear 1 Cloudflare Pages directory:
 * - `dist/ds/{registry,guard,color,type,motion,surface,system,preset-neutral,preset-editorial}.json`
 * - `dist/_headers`, `dist/robots.txt`, `dist/_redirects`
 */
export async function buildStaticRegistry(
  distDir: string = DEFAULT_REGISTRY_DIST_DIR,
): Promise<BuildRegistryResult> {
  const absDist = resolve(distDir);
  const dsDir = join(absDist, "ds");

  rmSync(absDist, { recursive: true, force: true });
  mkdirSync(dsDir, { recursive: true });

  const serialized = await serializeDsRegistry();
  const emittedFiles: string[] = [];

  const writeJson = (relPath: string, data: unknown): void => {
    const absPath = join(absDist, relPath);
    writeFileSync(absPath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
    emittedFiles.push(relPath);
  };

  writeJson("ds/registry.json", serialized.index);
  for (const name of DS_ITEM_ORDER) {
    writeJson(`ds/${name}.json`, serialized.items[name]);
  }

  const headersContent = readFileSync(SOURCE_HEADERS_PATH, "utf8");
  writeFileSync(join(absDist, "_headers"), headersContent, "utf8");
  emittedFiles.push("_headers");

  writeFileSync(join(absDist, "robots.txt"), ROBOTS_TXT_CONTENT, "utf8");
  emittedFiles.push("robots.txt");

  writeFileSync(join(absDist, "_redirects"), REDIRECTS_CONTENT, "utf8");
  emittedFiles.push("_redirects");

  emittedFiles.sort();
  return { distDir: absDist, emittedFiles };
}

const isDirectMain =
  process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectMain) {
  const result = await buildStaticRegistry();
  process.stdout.write(
    `Built Stage 1 static registry (${result.emittedFiles.length} files) in ${result.distDir}.\n`,
  );
}
