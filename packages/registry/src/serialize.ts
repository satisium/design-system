import {
  buildStandaloneChecker,
  CANONICAL_VERIFY_CMD,
  getAllSkillTemplates,
  getSkillTemplate,
  type DesignSkillName,
} from "@satisium/design-checker";
import { manifest, type VirtualFileMap } from "@satisium/design-core";
import { compilePresetFiles } from "@satisium/design-presets";

export const REGISTRY_SCHEMA_URL = "https://ui.shadcn.com/schema/registry.json" as const;
export const REGISTRY_ITEM_SCHEMA_URL = "https://ui.shadcn.com/schema/registry-item.json" as const;
export const REGISTRY_NAME = "satisium" as const;
export const REGISTRY_HOMEPAGE = "https://satisium.com" as const;

export const FLAT_ITEM_NAME_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const DS_ITEM_ORDER = [
  "guard",
  "color",
  "type",
  "motion",
  "surface",
  "system",
  "preset-neutral",
  "preset-editorial",
] as const;

export type DsRegistryItemName = (typeof DS_ITEM_ORDER)[number];

export interface RegistryFileDescriptor {
  readonly path: string;
  readonly type: "registry:file";
  readonly target: string;
}

export interface RegistryFileWithContent extends RegistryFileDescriptor {
  readonly content: string;
}

export interface RegistryIndexItem {
  readonly name: DsRegistryItemName;
  readonly type: "registry:item";
  readonly title: string;
  readonly description: string;
  readonly dependencies: readonly string[];
  readonly files: readonly RegistryFileDescriptor[];
}

export interface RegistryIndexDocument {
  readonly $schema: typeof REGISTRY_SCHEMA_URL;
  readonly name: typeof REGISTRY_NAME;
  readonly homepage: typeof REGISTRY_HOMEPAGE;
  readonly items: readonly RegistryIndexItem[];
}

export interface RegistryItemDocument {
  readonly $schema: typeof REGISTRY_ITEM_SCHEMA_URL;
  readonly name: DsRegistryItemName;
  readonly type: "registry:item";
  readonly title: string;
  readonly description: string;
  readonly dependencies: readonly string[];
  readonly files: readonly RegistryFileWithContent[];
  readonly docs: string;
}

export interface SerializedDsRegistry {
  readonly index: RegistryIndexDocument;
  readonly items: Readonly<Record<DsRegistryItemName, RegistryItemDocument>>;
}

const CHECKER_REL_PATH = "scripts/check-design-contract.mjs" as const;
const LAYER_LINE = `@layer ${manifest.cascadeLayers.join(", ")};`;
const CORE_SKILL_COUNT = manifest.coreSkills.length;
const SPEC_VERSIONS = manifest.specVersions;

function skillRelPath(name: DesignSkillName): string {
  return `.agents/skills/${name}/SKILL.md`;
}

/**
 * Enforces the Split-Target Convention (`registry-strategy.md` v1.1 §3.1):
 * - Root tooling (`scripts/*`) & AI skills (`.agents/skills/*`) -> explicit `~/` prefix
 * - Compiled styles & sidecars (`styles/*`) -> omitted `~/` prefix (relative to project source root)
 * - Strictly forbids `~/src/` and `~/AGENTS.md`
 */
export function resolveSplitTarget(relPath: string): string {
  const clean = relPath.replace(/\\/g, "/").replace(/^\/+/, "");
  if (clean === "AGENTS.md" || clean.endsWith("/AGENTS.md")) {
    throw new Error(`Non-Destructive Law violation: refusing to ship "${clean}".`);
  }
  if (clean.startsWith("src/")) {
    throw new Error(`Split-Target violation: path "${clean}" must not hardcode "src/".`);
  }
  if (clean.startsWith("scripts/") || clean.startsWith(".agents/")) {
    return `~/${clean}`;
  }
  if (clean.startsWith("styles/")) {
    return clean;
  }
  throw new Error(`Unsupported registry file path "${clean}" for Split-Target mapping.`);
}

export function serializeFilesFromMap(fileMap: VirtualFileMap): readonly RegistryFileWithContent[] {
  const entries = Object.entries(fileMap).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return entries.map(([relPath, content]) => ({
    path: relPath,
    type: "registry:file",
    target: resolveSplitTarget(relPath),
    content,
  }));
}

function pickPrefix(source: VirtualFileMap, prefixes: readonly string[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, val] of Object.entries(source)) {
    if (prefixes.some((p) => key === p || key.startsWith(p))) {
      out[key] = val;
    }
  }
  return out;
}

function createItemDocument(params: {
  readonly name: DsRegistryItemName;
  readonly title: string;
  readonly description: string;
  readonly fileMap: VirtualFileMap;
  readonly docs: string;
}): RegistryItemDocument {
  if (!FLAT_ITEM_NAME_RE.test(params.name)) {
    throw new Error(`Flat-Path Mandate violation: invalid registry item name "${params.name}".`);
  }
  return {
    $schema: REGISTRY_ITEM_SCHEMA_URL,
    name: params.name,
    type: "registry:item",
    title: params.title,
    description: params.description,
    dependencies: [],
    files: serializeFilesFromMap(params.fileMap),
    docs: params.docs,
  };
}

function stripContentForIndex(item: RegistryItemDocument): RegistryIndexItem {
  return {
    name: item.name,
    type: item.type,
    title: item.title,
    description: item.description,
    dependencies: item.dependencies,
    files: item.files.map(({ path, type, target }) => ({ path, type, target })),
  };
}

/**
 * Compiles both MIT reference presets (`neutral` and `editorial`) and bundles the universal
 * zero-dep checker script + core unbranded skills into the complete 9-file
 * Stage 1 `/ds/*` static registry payload.
 */
export async function serializeDsRegistry(): Promise<SerializedDsRegistry> {
  const [checkerScript, neutralStyles, editorialStyles] = await Promise.all([
    buildStandaloneChecker(),
    compilePresetFiles("neutral"),
    compilePresetFiles("editorial"),
  ]);

  const allSkillsMap: Record<string, string> = {};
  for (const skill of getAllSkillTemplates()) {
    allSkillsMap[skillRelPath(skill.name)] = skill.content;
  }

  const pickSkills = (names: readonly DesignSkillName[]): Record<string, string> => {
    const out: Record<string, string> = {};
    for (const n of names) {
      out[skillRelPath(n)] = getSkillTemplate(n).content;
    }
    return out;
  };

  const guardItem = createItemDocument({
    name: "guard",
    title: "Design Contract Guard",
    description: `Zero-dependency sub-300ms AI anti-drift verifier and ${CORE_SKILL_COUNT} collision-free SKILL.md rules for existing shadcn repositories.`,
    fileMap: {
      [CHECKER_REL_PATH]: checkerScript,
      ...allSkillsMap,
    },
    docs: `Run \`${CANONICAL_VERIFY_CMD}\` immediately to verify design contract compliance across your repository (optionally wire it into package.json or CI).`,
  });

  const colorItem = createItemDocument({
    name: "color",
    title: `Color Socket (v${SPEC_VERSIONS.color})`,
    description:
      "Pure W3C CSS 1..N mode OKLCH color contract with color-scheme sync, static high-contrast safety, and sub-300ms verification.",
    fileMap: {
      ...pickPrefix(neutralStyles, ["styles/color/"]),
      [CHECKER_REL_PATH]: checkerScript,
      ...pickSkills(["design-contract", "color"]),
    },
    docs: `Declare \`${LAYER_LINE}\` on line 1 of globals.css, import \`./styles/color/color.generated.css\` (and \`./styles/color/color.tailwind.css\` if using Tailwind v4), and run \`node scripts/check-design-contract.mjs\`.`,
  });

  const typeItem = createItemDocument({
    name: "type",
    title: `UI Typography Socket (v${SPEC_VERSIONS.type})`,
    description:
      "Pure W3C CSS UI typography contract with fluid clamps, .typeset prose quarantine, 7-role compact app micro-scale, and sub-300ms verification.",
    fileMap: {
      ...pickPrefix(neutralStyles, ["styles/type/"]),
      [CHECKER_REL_PATH]: checkerScript,
      ...pickSkills(["design-contract", "typography"]),
    },
    docs: `Declare \`${LAYER_LINE}\` on line 1 of globals.css, import \`./styles/type/type.generated.css\` (and \`./styles/type/type.tailwind.css\` if using Tailwind v4), and run \`node scripts/check-design-contract.mjs\`.`,
  });

  const motionItem = createItemDocument({
    name: "motion",
    title: `Motion Socket (v${SPEC_VERSIONS.motion})`,
    description:
      "Analytical ODE spring motion contract with pure W3C CSS utilities, zero-import TS physics, 120ms reduced-motion safety, and sub-300ms verification.",
    fileMap: {
      ...pickPrefix(neutralStyles, ["styles/motion/"]),
      [CHECKER_REL_PATH]: checkerScript,
      ...pickSkills(["design-contract", "motion"]),
    },
    docs: `Declare \`${LAYER_LINE}\` on line 1 of globals.css, import \`./styles/motion/motion.generated.css\` (and \`./styles/motion/motion.tailwind.css\` if using Tailwind v4), and run \`node scripts/check-design-contract.mjs\`.`,
  });

  const surfaceItem = createItemDocument({
    name: "surface",
    title: `Surface Contract (v${SPEC_VERSIONS.surface})`,
    description:
      "Static shape radius anchor and 1..N mode-aware elevation shadow tokens synced automatically to color-scheme.",
    fileMap: {
      ...pickPrefix(neutralStyles, ["styles/surface/"]),
      [CHECKER_REL_PATH]: checkerScript,
      ...pickSkills(["design-contract", "surface"]),
    },
    docs: `Declare \`${LAYER_LINE}\` on line 1 of globals.css, import \`./styles/surface/surface.generated.css\` (and \`./styles/surface/surface.tailwind.css\` if using Tailwind v4), and run \`node scripts/check-design-contract.mjs\`.`,
  });

  const systemItem = createItemDocument({
    name: "system",
    title: "Full Design System Starter (Neutral)",
    description: `Complete 4-layer compiled design system (Surface v${SPEC_VERSIONS.surface}, Color v${SPEC_VERSIONS.color}, UI Typography v${SPEC_VERSIONS.type}, Motion v${SPEC_VERSIONS.motion}) plus sub-300ms verifier and ${CORE_SKILL_COUNT} collision-free AI skills.`,
    fileMap: {
      ...neutralStyles,
      [CHECKER_REL_PATH]: checkerScript,
      ...allSkillsMap,
    },
    docs: `Declare \`${LAYER_LINE}\` on line 1 of globals.css, import \`./styles/surface/surface.generated.css\`, \`./styles/color/color.generated.css\`, \`./styles/type/type.generated.css\`, \`./styles/motion/motion.generated.css\` (plus \`*.tailwind.css\` bridges if using Tailwind v4), and run \`node scripts/check-design-contract.mjs\`.`,
  });

  const presetNeutralItem = createItemDocument({
    name: "preset-neutral",
    title: "Neutral Preset (Styles Only)",
    description:
      "Clean monochrome 4-mode (light/sepia/dark/dim) reference pack shipping strictly replaceable styles/* outputs for zero-prompt hot-swapping.",
    fileMap: neutralStyles,
    docs: "Styles-only preset pack. Hot-swap freely against any other preset without overwriting scripts/check-design-contract.mjs or .agents/skills/*.",
  });

  const presetEditorialItem = createItemDocument({
    name: "preset-editorial",
    title: "Editorial Preset (Styles Only)",
    description:
      "Warm serif/terracotta editorial reference pack shipping strictly replaceable styles/* outputs for zero-JSX, zero-prompt hot-swapping.",
    fileMap: editorialStyles,
    docs: "Styles-only preset pack. Hot-swap freely against preset-neutral with zero JSX edits and zero script/skill overwrite prompts.",
  });

  const items: Record<DsRegistryItemName, RegistryItemDocument> = {
    guard: guardItem,
    color: colorItem,
    type: typeItem,
    motion: motionItem,
    surface: surfaceItem,
    system: systemItem,
    "preset-neutral": presetNeutralItem,
    "preset-editorial": presetEditorialItem,
  };

  const index: RegistryIndexDocument = {
    $schema: REGISTRY_SCHEMA_URL,
    name: REGISTRY_NAME,
    homepage: REGISTRY_HOMEPAGE,
    items: DS_ITEM_ORDER.map((name) => stripContentForIndex(items[name])),
  };

  return { index, items };
}
