import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdtempSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { CANONICAL_VERIFY_CMD } from "@satisium/design-checker";
import { manifest } from "@satisium/design-core";
import { DEFAULT_REGISTRY_DIST_DIR } from "./build-registry.js";
import {
  DS_ITEM_ORDER,
  FLAT_ITEM_NAME_RE,
  REGISTRY_HOMEPAGE,
  REGISTRY_ITEM_SCHEMA_URL,
  REGISTRY_NAME,
  REGISTRY_SCHEMA_URL,
  type DsRegistryItemName,
  type RegistryIndexDocument,
  type RegistryItemDocument,
} from "./serialize.js";

const BINARY_OR_BASE64_RE = /\.(?:woff2?|ttf|otf|png|jpe?g|webp|mp4)\b|;base64,/i;
const PRIVATE_ORG_RE = /satisium-org|satisium-modules|satisium\/pro/i;

const EXPECTED_PRESET_STYLE_TARGETS = [
  "styles/color/color.contract.json",
  "styles/color/color.generated.css",
  "styles/color/color.tailwind.css",
  "styles/motion/motion.contract.json",
  "styles/motion/motion.generated.css",
  "styles/motion/motion.generated.ts",
  "styles/motion/motion.tailwind.css",
  "styles/surface/surface.contract.json",
  "styles/surface/surface.generated.css",
  "styles/surface/surface.tailwind.css",
  "styles/type/type.contract.json",
  "styles/type/type.generated.css",
  "styles/type/type.preload.json",
  "styles/type/type.tailwind.css",
];

const EXPECTED_ALL_SKILL_TARGETS = manifest.coreSkills
  .map((name) => `~/.agents/skills/${name}/SKILL.md`)
  .sort();

const EXPECTED_TARGETS_BY_ITEM: Readonly<Record<DsRegistryItemName, readonly string[]>> = {
  guard: [...EXPECTED_ALL_SKILL_TARGETS, "~/scripts/check-design-contract.mjs"].sort(),
  color: [
    "styles/color/color.contract.json",
    "styles/color/color.generated.css",
    "styles/color/color.tailwind.css",
    "~/.agents/skills/color/SKILL.md",
    "~/.agents/skills/design-contract/SKILL.md",
    "~/scripts/check-design-contract.mjs",
  ].sort(),
  type: [
    "styles/type/type.contract.json",
    "styles/type/type.generated.css",
    "styles/type/type.preload.json",
    "styles/type/type.tailwind.css",
    "~/.agents/skills/design-contract/SKILL.md",
    "~/.agents/skills/typography/SKILL.md",
    "~/scripts/check-design-contract.mjs",
  ].sort(),
  motion: [
    "styles/motion/motion.contract.json",
    "styles/motion/motion.generated.css",
    "styles/motion/motion.generated.ts",
    "styles/motion/motion.tailwind.css",
    "~/.agents/skills/design-contract/SKILL.md",
    "~/.agents/skills/motion/SKILL.md",
    "~/scripts/check-design-contract.mjs",
  ].sort(),
  surface: [
    "styles/surface/surface.contract.json",
    "styles/surface/surface.generated.css",
    "styles/surface/surface.tailwind.css",
    "~/.agents/skills/design-contract/SKILL.md",
    "~/.agents/skills/surface/SKILL.md",
    "~/scripts/check-design-contract.mjs",
  ].sort(),
  system: [
    ...EXPECTED_PRESET_STYLE_TARGETS,
    ...EXPECTED_ALL_SKILL_TARGETS,
    "~/scripts/check-design-contract.mjs",
  ].sort(),
  "preset-neutral": [...EXPECTED_PRESET_STYLE_TARGETS].sort(),
  "preset-editorial": [...EXPECTED_PRESET_STYLE_TARGETS].sort(),
};

export interface RegistryValidationReport {
  readonly valid: boolean;
  readonly errors: readonly string[];
  readonly shadcnCliPassed: boolean;
  readonly itemsValidated: number;
}

function resolveShadcnBinPath(): string {
  const req = createRequire(import.meta.url);
  const entryPath = req.resolve("shadcn");
  let dir = dirname(entryPath);
  while (true) {
    const pkgPath = join(dir, "package.json");
    if (existsSync(pkgPath)) {
      const pkg = JSON.parse(readFileSync(pkgPath, "utf8")) as {
        name?: string;
        bin?: string | Record<string, string>;
      };
      if (pkg.name === "shadcn") {
        const binRel = typeof pkg.bin === "string" ? pkg.bin : pkg.bin?.["shadcn"];
        if (!binRel) {
          throw new Error("Could not resolve shadcn CLI binary from shadcn/package.json.");
        }
        return resolve(dir, binRel);
      }
    }
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return entryPath;
}

function listAllFilesRecursive(dir: string, prefix = ""): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      out.push(...listAllFilesRecursive(join(dir, entry.name), rel));
    } else if (entry.isFile()) {
      out.push(rel);
    }
  }
  return out.sort();
}

interface ParsedHeaderRule {
  readonly pattern: string;
  readonly host: string;
  readonly pathPattern: string;
  readonly headerNames: ReadonlySet<string>;
}

function parseHeaderRules(headersText: string): ParsedHeaderRule[] {
  const rules: ParsedHeaderRule[] = [];
  let current: {
    pattern: string;
    host: string;
    pathPattern: string;
    headerNames: Set<string>;
  } | null = null;

  for (const rawLine of headersText.split(/\r?\n/)) {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;

    if (!/^\s/.test(rawLine)) {
      const urlMatch = /^(https?:\/\/[^/]+)(\/.*)$/.exec(trimmed);
      const host = urlMatch?.[1] ?? "";
      const pathPattern = urlMatch?.[2] ?? trimmed;
      current = { pattern: trimmed, host, pathPattern, headerNames: new Set() };
      rules.push(current);
    } else if (current) {
      const colonIdx = trimmed.indexOf(":");
      if (colonIdx > 0) {
        const name = trimmed.slice(0, colonIdx).trim().toLowerCase();
        if (name && !name.startsWith("!")) {
          current.headerNames.add(name);
        }
      }
    }
  }
  return rules;
}

function pathPatternsOverlap(a: string, b: string): boolean {
  if (a === b) return true;
  const aPrefix = a.endsWith("*") ? a.slice(0, -1) : null;
  const bPrefix = b.endsWith("*") ? b.slice(0, -1) : null;
  if (aPrefix !== null && b.startsWith(aPrefix)) return true;
  if (bPrefix !== null && a.startsWith(bPrefix)) return true;
  if (
    aPrefix !== null &&
    bPrefix !== null &&
    (aPrefix.startsWith(bPrefix) || bPrefix.startsWith(aPrefix))
  ) {
    return true;
  }
  return false;
}

function findOverlappingHeaderRules(headersText: string): string[] {
  const rules = parseHeaderRules(headersText);
  const conflicts: string[] = [];
  for (let i = 0; i < rules.length; i += 1) {
    const r1 = rules[i];
    if (!r1) continue;
    for (let j = i + 1; j < rules.length; j += 1) {
      const r2 = rules[j];
      if (!r2) continue;
      if (r1.host !== r2.host) continue;
      if (!pathPatternsOverlap(r1.pathPattern, r2.pathPattern)) continue;
      for (const h of r1.headerNames) {
        if (r2.headerNames.has(h)) {
          conflicts.push(
            `dist/_headers overlapping rules "${r1.pattern}" and "${r2.pattern}" both set header "${h}" (Cloudflare Pages appends duplicates).`,
          );
        }
      }
    }
  }
  return conflicts;
}

/**
 * Validates all 7 Stage 1 conformance gates (`registry-strategy.md` v1.1 §9 & `state-2.md` §5.2–5.3)
 * plus live `shadcn registry validate` execution against `dist/ds/registry.json`.
 */
export function validateStaticRegistry(
  distDir: string = DEFAULT_REGISTRY_DIST_DIR,
): RegistryValidationReport {
  const absDist = resolve(distDir);
  const errors: string[] = [];
  let shadcnCliPassed = false;

  if (!existsSync(absDist)) {
    return {
      valid: false,
      errors: [`Registry dist directory does not exist: ${absDist}`],
      shadcnCliPassed: false,
      itemsValidated: 0,
    };
  }

  // Gate 0: Pure static dist/ (zero stray compiled .js/.d.ts/.map files)
  const actualDistFiles = listAllFilesRecursive(absDist);
  const expectedDistFiles = [
    "_headers",
    "_redirects",
    "robots.txt",
    "ds/registry.json",
    ...DS_ITEM_ORDER.map((name) => `ds/${name}.json`),
  ].sort();

  if (JSON.stringify(actualDistFiles) !== JSON.stringify(expectedDistFiles)) {
    errors.push(
      `Unexpected dist/ file layout. Expected [${expectedDistFiles.join(", ")}], found [${actualDistFiles.join(", ")}].`,
    );
  }

  // Gate 7: Static hosting hygiene (_headers, robots.txt, _redirects)
  const headersPath = join(absDist, "_headers");
  if (!existsSync(headersPath)) {
    errors.push("Missing dist/_headers.");
  } else {
    const headersText = readFileSync(headersPath, "utf8");
    if (!headersText.includes("Access-Control-Allow-Origin: *")) {
      errors.push("dist/_headers missing Access-Control-Allow-Origin: *.");
    }
    if (!headersText.includes("Content-Type: application/json; charset=utf-8")) {
      errors.push("dist/_headers missing Content-Type: application/json; charset=utf-8.");
    }
    if (!headersText.includes("X-Robots-Tag: noindex, nofollow")) {
      errors.push("dist/_headers missing X-Robots-Tag: noindex, nofollow.");
    }
    if (!headersText.includes("https://:project.pages.dev/*")) {
      errors.push("dist/_headers missing https://:project.pages.dev/* noindex rule.");
    }
    errors.push(...findOverlappingHeaderRules(headersText));
  }

  const robotsPath = join(absDist, "robots.txt");
  if (
    !existsSync(robotsPath) ||
    readFileSync(robotsPath, "utf8").trim() !== "User-agent: *\nDisallow: /"
  ) {
    errors.push("dist/robots.txt missing or does not disallow /.");
  }

  const redirectsPath = join(absDist, "_redirects");
  if (
    !existsSync(redirectsPath) ||
    readFileSync(redirectsPath, "utf8").trim() !== `/ ${REGISTRY_HOMEPAGE} 302`
  ) {
    errors.push(`dist/_redirects missing or does not redirect / to ${REGISTRY_HOMEPAGE} 302.`);
  }

  // Parse root index (Gate 2 & Gate 3)
  const indexPath = join(absDist, "ds", "registry.json");
  if (!existsSync(indexPath)) {
    return {
      valid: false,
      errors: [...errors, "Missing dist/ds/registry.json."],
      shadcnCliPassed: false,
      itemsValidated: 0,
    };
  }

  const indexRaw = readFileSync(indexPath, "utf8");
  const indexDoc = JSON.parse(indexRaw) as RegistryIndexDocument;

  if (indexDoc.$schema !== REGISTRY_SCHEMA_URL) {
    errors.push(`ds/registry.json $schema mismatch: ${indexDoc.$schema}`);
  }
  if (indexDoc.name !== REGISTRY_NAME) {
    errors.push(`ds/registry.json name mismatch: ${indexDoc.name}`);
  }
  if (indexDoc.homepage !== REGISTRY_HOMEPAGE) {
    errors.push(`ds/registry.json homepage mismatch: ${indexDoc.homepage}`);
  }

  const indexNames = indexDoc.items.map((it) => it.name);
  if (JSON.stringify(indexNames) !== JSON.stringify([...DS_ITEM_ORDER])) {
    errors.push(
      `ds/registry.json items mismatch. Expected [${DS_ITEM_ORDER.join(", ")}], found [${indexNames.join(", ")}].`,
    );
  }

  for (const item of indexDoc.items) {
    if (!FLAT_ITEM_NAME_RE.test(item.name)) {
      errors.push(`ds/registry.json item "${item.name}" violates flat-name regex.`);
    }
    for (const file of item.files) {
      if ("content" in file) {
        errors.push(
          `ds/registry.json item "${item.name}" file "${file.path}" must NOT include content.`,
        );
      }
    }
  }

  // Validate every built item (Gates 2, 4, 5, 6) and stage files for Gate 1 (`shadcn registry validate`)
  const stagedFiles = new Map<string, string>();
  const checkerContents = new Set<string>();
  let itemsValidated = 0;

  for (const name of DS_ITEM_ORDER) {
    const itemPath = join(absDist, "ds", `${name}.json`);
    if (!existsSync(itemPath)) {
      errors.push(`Missing dist/ds/${name}.json.`);
      continue;
    }

    const raw = readFileSync(itemPath, "utf8");
    if (PRIVATE_ORG_RE.test(raw)) {
      errors.push(`ds/${name}.json contains forbidden private-org reference.`);
    }

    const doc = JSON.parse(raw) as RegistryItemDocument;
    itemsValidated += 1;

    if (doc.$schema !== REGISTRY_ITEM_SCHEMA_URL) {
      errors.push(`ds/${name}.json $schema mismatch: ${doc.$schema}`);
    }
    if (doc.name !== name || !FLAT_ITEM_NAME_RE.test(doc.name)) {
      errors.push(`ds/${name}.json invalid name "${doc.name}".`);
    }
    if (!Array.isArray(doc.dependencies) || doc.dependencies.length !== 0) {
      errors.push(`ds/${name}.json must have dependencies: [] (zero brand-lock).`);
    }

    const targets = doc.files.map((f) => f.target).sort();
    const expectedTargets = EXPECTED_TARGETS_BY_ITEM[name];
    if (JSON.stringify(targets) !== JSON.stringify(expectedTargets)) {
      errors.push(
        `ds/${name}.json targets mismatch. Expected [${expectedTargets.join(", ")}], found [${targets.join(", ")}].`,
      );
    }

    for (const file of doc.files) {
      if (file.target.includes("AGENTS.md") || file.target.startsWith("~/src/")) {
        errors.push(`ds/${name}.json forbidden target "${file.target}".`);
      }
      if (file.path.startsWith("scripts/") || file.path.startsWith(".agents/")) {
        if (!file.target.startsWith("~/")) {
          errors.push(
            `ds/${name}.json tooling/skill target "${file.target}" must start with "~/".`,
          );
        }
      }
      if (file.path.startsWith("styles/") && file.target.startsWith("~/")) {
        errors.push(`ds/${name}.json style target "${file.target}" must omit "~/".`);
      }
      if (typeof file.content !== "string" || file.content.length === 0) {
        errors.push(`ds/${name}.json file "${file.path}" has empty content.`);
      }
      if (BINARY_OR_BASE64_RE.test(file.content)) {
        errors.push(`ds/${name}.json file "${file.path}" contains binary/base64 reference.`);
      }
      if (file.path.endsWith(".contract.json")) {
        const parsed = JSON.parse(file.content) as { contractVersion?: unknown };
        if (parsed.contractVersion !== manifest.contractVersion) {
          errors.push(
            `ds/${name}.json sidecar "${file.path}" must declare contractVersion: ${manifest.contractVersion}.`,
          );
        }
      }
      if (file.path === "scripts/check-design-contract.mjs") {
        checkerContents.add(file.content);
      }
      if (file.path.endsWith("/SKILL.md")) {
        if (!file.content.includes(CANONICAL_VERIFY_CMD)) {
          errors.push(
            `ds/${name}.json skill "${file.path}" must reference "${CANONICAL_VERIFY_CMD}".`,
          );
        }
        if (file.content.includes("verify:design:fast")) {
          errors.push(
            `ds/${name}.json skill "${file.path}" must not reference non-existent "verify:design:fast".`,
          );
        }
        if (/satisium/i.test(file.content)) {
          errors.push(`ds/${name}.json skill "${file.path}" must remain 100% unbranded.`);
        }
      }
      if (!stagedFiles.has(file.path)) {
        stagedFiles.set(file.path, file.content);
      }
    }

    if (doc.docs.includes("verify:design:fast")) {
      errors.push(`ds/${name}.json docs must not reference non-existent "verify:design:fast".`);
    }
    if (
      doc.files.some((f) => f.path === "scripts/check-design-contract.mjs") &&
      !doc.docs.includes(CANONICAL_VERIFY_CMD)
    ) {
      errors.push(`ds/${name}.json docs must reference "${CANONICAL_VERIFY_CMD}".`);
    }
  }

  if (checkerContents.size !== 1) {
    errors.push(
      `Expected 1 identical universal check-design-contract.mjs across all items, found ${checkerContents.size} distinct versions.`,
    );
  }

  // Gate 1: Run official `shadcn registry validate` against staged `registry.json` + relative files
  const stageDir = mkdtempSync(join(tmpdir(), "satisium-shadcn-validate-"));
  try {
    writeFileSync(join(stageDir, "registry.json"), indexRaw, "utf8");
    for (const [relPath, content] of stagedFiles.entries()) {
      const dest = join(stageDir, relPath);
      mkdirSync(dirname(dest), { recursive: true });
      writeFileSync(dest, content, "utf8");
    }

    const shadcnBin = resolveShadcnBinPath();
    const res = spawnSync(
      process.execPath,
      [shadcnBin, "registry", "validate", join(stageDir, "registry.json"), "--cwd", stageDir],
      { encoding: "utf8" },
    );

    if (res.status === 0) {
      shadcnCliPassed = true;
    } else {
      errors.push(
        `shadcn registry validate failed (exit ${res.status}): ${(res.stderr || res.stdout).trim()}`,
      );
    }
  } finally {
    rmSync(stageDir, { recursive: true, force: true });
  }

  return {
    valid: errors.length === 0 && shadcnCliPassed,
    errors,
    shadcnCliPassed,
    itemsValidated,
  };
}

const isDirectMain =
  process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectMain) {
  const report = validateStaticRegistry();
  if (!report.valid) {
    for (const err of report.errors) {
      process.stderr.write(`Registry validation error: ${err}\n`);
    }
    process.exit(1);
  }
  process.stdout.write(
    `Registry validation passed: ${report.itemsValidated} items + shadcn registry validate OK.\n`,
  );
}
