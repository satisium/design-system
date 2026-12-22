import { Buffer } from "node:buffer";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const REPORT_MODE = process.argv.includes("--report");

/**
 * @typedef {{
 *   contractVersion: number;
 *   specVersions: {
 *     color: string;
 *     type: string;
 *     typeset: string;
 *     motion: string;
 *     surface: string;
 *   };
 *   motionRuntimeTargets: string[];
 *   cascadeLayers: string[];
 *   coreSkills: string[];
 *   cliSkills: string[];
 *   checkerProfiles: string[];
 *   defaultCheckerProfile: string;
 * }} DesignManifest
 */

/** @type {Array<{ area: string; file: string; expected: string; actual: string; detail: string }>} */
const mismatches = [];

function recordMismatch(area, file, expected, actual, detail) {
  mismatches.push({ area, file, expected, actual, detail });
}

function readText(relPath) {
  return readFileSync(join(REPO_ROOT, relPath), "utf8");
}

function arraysEqual(a, b) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function setsEqual(a, b) {
  const sa = [...new Set(a)].sort();
  const sb = [...new Set(b)].sort();
  return arraysEqual(sa, sb);
}

function extractStringArray(source, re) {
  const m = re.exec(source);
  if (!m) return null;
  const values = [];
  const itemRe = /"([^"]+)"/g;
  let im;
  while ((im = itemRe.exec(m[1])) !== null) {
    values.push(im[1]);
  }
  return values;
}

function checkVersionMentions(area, relPath, source, manifest) {
  const checks = [
    {
      label: "color",
      expected: manifest.specVersions.color,
      re: /\bColor(?:\s+(?:Engine|Socket))?\s+\(?v(\d+\.\d+)/g,
    },
    {
      label: "type",
      expected: manifest.specVersions.type,
      re: /\b(?:UI Typography|Type)(?:\s+(?:Engine|Socket))?\s+\(?v(\d+\.\d+)/g,
    },
    {
      label: "typeset",
      expected: manifest.specVersions.typeset,
      re: /\bTypeset(?:\s+(?:Engine|Socket))?\s+\(?v(\d+\.\d+)/g,
    },
    {
      label: "motion",
      expected: manifest.specVersions.motion,
      re: /\bMotion(?:\s+(?:Engine|Socket))?\s+\(?v(\d+\.\d+)/g,
    },
    {
      label: "surface",
      expected: manifest.specVersions.surface,
      re: /\bSurface(?:\s+(?:Contract|Socket))?\s+\(?v(\d+\.\d+)/g,
    },
  ];

  for (const check of checks) {
    let m;
    while ((m = check.re.exec(source)) !== null) {
      if (m[1] !== check.expected) {
        recordMismatch(
          area,
          relPath,
          `${check.label} v${check.expected}`,
          `${check.label} v${m[1]}`,
          `Hardcoded version reference "${m[0]}" does not match manifest.specVersions.${check.label}`,
        );
      }
    }
  }
}

function main() {
  const manifestRelPath = "packages/core/src/manifest.json";
  /** @type {DesignManifest} */
  const manifest = JSON.parse(readText(manifestRelPath));

  // 1. packages/core/src/shared/constants.ts — versions & 12 cascade layers
  const constantsRel = "packages/core/src/shared/constants.ts";
  const constantsSrc = readText(constantsRel);

  const contractMatch = /export const CONTRACT_VERSION\s*=\s*(\d+)/.exec(constantsSrc);
  const actualContract = contractMatch ? Number(contractMatch[1]) : null;
  if (actualContract !== manifest.contractVersion) {
    recordMismatch(
      "core-constants",
      constantsRel,
      String(manifest.contractVersion),
      String(actualContract),
      "CONTRACT_VERSION does not match manifest.contractVersion",
    );
  }

  const versionConsts = [
    ["COLOR_SPEC_VERSION", "color"],
    ["TYPE_SPEC_VERSION", "type"],
    ["TYPESET_SPEC_VERSION", "typeset"],
    ["MOTION_SPEC_VERSION", "motion"],
    ["SURFACE_V2_SPEC_VERSION", "surface"],
  ];
  for (const [constName, key] of versionConsts) {
    const m = new RegExp(`export const ${constName}\\s*=\\s*"([^"]+)"`).exec(constantsSrc);
    const actual = m ? m[1] : null;
    const expected = manifest.specVersions[key];
    if (actual !== expected) {
      recordMismatch(
        "core-constants",
        constantsRel,
        `${constName}="${expected}"`,
        `${constName}="${actual}"`,
        `${constName} does not match manifest.specVersions.${key}`,
      );
    }
  }

  const actualLayers = extractStringArray(
    constantsSrc,
    /export const CANONICAL_CASCADE_LAYERS\s*=\s*\[([\s\S]*?)\]\s*as const;/,
  );
  if (!actualLayers || !arraysEqual(actualLayers, manifest.cascadeLayers)) {
    recordMismatch(
      "core-constants",
      constantsRel,
      JSON.stringify(manifest.cascadeLayers),
      JSON.stringify(actualLayers),
      "CANONICAL_CASCADE_LAYERS does not match manifest.cascadeLayers",
    );
  }

  // 2. packages/presets/* — Surface v2.0 schema check
  const presetsDir = join(REPO_ROOT, "packages/presets");
  const presetEntries = readdirSync(presetsDir, { withFileTypes: true }).filter(
    (d) =>
      d.isDirectory() &&
      !["dist", "node_modules", "src"].includes(d.name) &&
      existsSync(join(presetsDir, d.name, "design-system")),
  );
  for (const entry of presetEntries) {
    const surfaceCfgRel = `packages/presets/${entry.name}/design-system/surface.config.ts`;
    if (!existsSync(join(REPO_ROOT, surfaceCfgRel))) {
      recordMismatch(
        "presets",
        surfaceCfgRel,
        `Surface v${manifest.specVersions.surface} config`,
        "missing",
        `Preset "${entry.name}" is missing surface.config.ts`,
      );
      continue;
    }
    const surfaceCfgSrc = readText(surfaceCfgRel);
    const hasV2Marker =
      /\bversion\s*:\s*2\b/.test(surfaceCfgSrc) ||
      /\b(?:radiusSteps|elevation|borders|layers|glass|scrollbar)\s*:/.test(surfaceCfgSrc);
    if (manifest.specVersions.surface === "2.0" && !hasV2Marker) {
      recordMismatch(
        "presets",
        surfaceCfgRel,
        `Surface v${manifest.specVersions.surface} schema`,
        "legacy Surface v1.3 schema ({ radius })",
        `Preset "${entry.name}" surface.config.ts uses legacy Surface v1.3 schema`,
      );
    }
  }

  // 3. packages/core/src/preset/validate-preset.ts — surface compiler version & version mentions
  const validatorRel = "packages/core/src/preset/validate-preset.ts";
  const validatorSrc = readText(validatorRel);
  if (manifest.specVersions.surface === "2.0") {
    const callsLegacy = /\bcompileSurface\s*\(/.test(validatorSrc);
    const callsV2 = /\bcompileSurfaceV2\s*\(/.test(validatorSrc);
    if (callsLegacy || !callsV2) {
      recordMismatch(
        "validate-preset",
        validatorRel,
        "compileSurfaceV2()",
        callsLegacy ? "compileSurface() (v1.3)" : "missing compileSurfaceV2()",
        `validateSurfacePreset() must use compileSurfaceV2() for Surface v${manifest.specVersions.surface}`,
      );
    }
  }
  checkVersionMentions("validate-preset", validatorRel, validatorSrc, manifest);

  // 4. packages/registry/src/serialize.ts — versions, layers, filenames, skills
  const serializeRel = "packages/registry/src/serialize.ts";
  const serializeSrc = readText(serializeRel);

  const layerLineMatch = /const LAYER_LINE\s*=\s*"@layer ([^;]+);";/.exec(serializeSrc);
  const derivesLayerLine =
    /const LAYER_LINE\s*=\s*`@layer \$\{manifest\.cascadeLayers\.join\(/.test(serializeSrc);
  if (!derivesLayerLine && layerLineMatch) {
    const serializedLayers = layerLineMatch[1].split(",").map((s) => s.trim());
    if (!arraysEqual(serializedLayers, manifest.cascadeLayers)) {
      recordMismatch(
        "registry-serialize",
        serializeRel,
        JSON.stringify(manifest.cascadeLayers),
        JSON.stringify(serializedLayers),
        "LAYER_LINE does not match manifest.cascadeLayers",
      );
    }
  }

  checkVersionMentions("registry-serialize", serializeRel, serializeSrc, manifest);

  if (manifest.specVersions.surface === "2.0" && serializeSrc.includes("styles/surface.css")) {
    recordMismatch(
      "registry-serialize",
      serializeRel,
      "styles/surface/surface.generated.css",
      "styles/surface.css",
      'Surface v2.0 registry must emit "surface.generated.css" instead of legacy "styles/surface.css"',
    );
  }

  const skillCountRe =
    /\b(\d+)\s+collision-free(?:\s+unbranded|\s+AI)?\s+(?:skills?|SKILL\.md\s+rules?)\b/g;
  let scm;
  while ((scm = skillCountRe.exec(serializeSrc)) !== null) {
    if (Number(scm[1]) !== manifest.coreSkills.length) {
      recordMismatch(
        "registry-serialize",
        serializeRel,
        `${manifest.coreSkills.length} skills`,
        `${scm[1]} skills`,
        `Hardcoded skill count "${scm[0]}" does not match manifest.coreSkills.length`,
      );
    }
  }

  const surfaceItemMatch = /name:\s*"surface",[\s\S]*?pickSkills\(\[([^\]]*)\]\)/.exec(
    serializeSrc,
  );
  if (surfaceItemMatch) {
    const picked = [];
    const sr = /"([^"]+)"/g;
    let pm;
    while ((pm = sr.exec(surfaceItemMatch[1])) !== null) {
      picked.push(pm[1]);
    }
    if (manifest.coreSkills.includes("surface") && !picked.includes("surface")) {
      recordMismatch(
        "registry-serialize",
        serializeRel,
        'surface item includes "surface" skill',
        `pickSkills(${JSON.stringify(picked)})`,
        'Registry "surface" item does not ship the "surface" skill',
      );
    }
  }

  // 5. packages/registry/src/validate-registry.ts — coreSkills & surface filename
  const valRegRel = "packages/registry/src/validate-registry.ts";
  const valRegSrc = readText(valRegRel);

  const derivesRegSkills =
    /const EXPECTED_ALL_SKILL_TARGETS\s*=\s*manifest\.coreSkills\s*\.map\(/.test(valRegSrc);
  if (!derivesRegSkills) {
    const expectedSkillTargets = extractStringArray(
      valRegSrc,
      /const EXPECTED_ALL_SKILL_TARGETS\s*=\s*\[([\s\S]*?)\];/,
    );
    const actualRegSkills = (expectedSkillTargets ?? [])
      .map((t) => /^~\/\.agents\/skills\/([^/]+)\/SKILL\.md$/.exec(t)?.[1])
      .filter(Boolean);
    if (!setsEqual(actualRegSkills, manifest.coreSkills)) {
      const missing = manifest.coreSkills.filter((s) => !actualRegSkills.includes(s));
      const extra = actualRegSkills.filter((s) => !manifest.coreSkills.includes(s));
      recordMismatch(
        "registry-validate",
        valRegRel,
        JSON.stringify([...manifest.coreSkills].sort()),
        JSON.stringify([...actualRegSkills].sort()),
        `EXPECTED_ALL_SKILL_TARGETS mismatch (missing: [${missing.join(", ")}], extra: [${extra.join(", ")}])`,
      );
    }
  }

  if (manifest.specVersions.surface === "2.0" && valRegSrc.includes('"styles/surface.css"')) {
    recordMismatch(
      "registry-validate",
      valRegRel,
      "styles/surface/surface.generated.css",
      "styles/surface.css",
      'validate-registry.ts expects legacy "styles/surface.css" instead of Surface v2.0 "surface.generated.css"',
    );
  }

  const contractVerCheckMatch = /parsed\.contractVersion\s*!==\s*(\d+)/.exec(valRegSrc);
  if (contractVerCheckMatch && Number(contractVerCheckMatch[1]) !== manifest.contractVersion) {
    recordMismatch(
      "registry-validate",
      valRegRel,
      String(manifest.contractVersion),
      contractVerCheckMatch[1],
      "contractVersion check does not match manifest.contractVersion",
    );
  }

  // 6. packages/checker/src/templates/skills.ts — coreSkills parity & cliSkills separation
  const skillsRel = "packages/checker/src/templates/skills.ts";
  const skillsSrc = readText(skillsRel);

  const actualCheckerSkills = extractStringArray(
    skillsSrc,
    /export const SKILL_ORDER(?:\s*:\s*[^=]+)?\s*=\s*\[([\s\S]*?)\]\s*as const;/,
  );
  if (!actualCheckerSkills || !setsEqual(actualCheckerSkills, manifest.coreSkills)) {
    const actualList = actualCheckerSkills ?? [];
    const missing = manifest.coreSkills.filter((s) => !actualList.includes(s));
    const extra = actualList.filter((s) => !manifest.coreSkills.includes(s));
    recordMismatch(
      "checker-skills",
      skillsRel,
      JSON.stringify([...manifest.coreSkills].sort()),
      JSON.stringify([...actualList].sort()),
      `SKILL_ORDER mismatch (missing: [${missing.join(", ")}], extra: [${extra.join(", ")}])`,
    );
  }

  for (const cliSkill of manifest.cliSkills) {
    if (actualCheckerSkills?.includes(cliSkill)) {
      recordMismatch(
        "checker-skills",
        skillsRel,
        `cliSkills ("${cliSkill}") excluded from coreSkills`,
        `"${cliSkill}" found in SKILL_ORDER`,
        `CLI skill "${cliSkill}" must not be mixed into SKILL_ORDER / coreSkills`,
      );
    }
  }

  // 7. Checker rule messages referencing .agents/skills/*/SKILL.md
  const rulesDir = join(REPO_ROOT, "packages/checker/src/rules");
  const ruleFiles = readdirSync(rulesDir)
    .filter((f) => f.endsWith(".ts"))
    .sort();
  const skillRefRe = /\.agents\/skills\/([a-z0-9-]+)\/SKILL\.md/g;
  const shippedSkills = new Set(actualCheckerSkills ?? []);
  const coreSkillSet = new Set(manifest.coreSkills);

  for (const fileName of ruleFiles) {
    const relRulePath = `packages/checker/src/rules/${fileName}`;
    const src = readText(relRulePath);
    const seen = new Set();
    let rm;
    while ((rm = skillRefRe.exec(src)) !== null) {
      const skillName = rm[1];
      if (seen.has(skillName)) continue;
      seen.add(skillName);
      if (!coreSkillSet.has(skillName)) {
        recordMismatch(
          "checker-rule-skill-ref",
          relRulePath,
          `skill in manifest.coreSkills`,
          `.agents/skills/${skillName}/SKILL.md`,
          `Rule references skill "${skillName}" which is not listed in manifest.coreSkills`,
        );
      }
      if (!shippedSkills.has(skillName)) {
        recordMismatch(
          "checker-rule-skill-ref",
          relRulePath,
          `shipped skill template "${skillName}" in ${skillsRel}`,
          `missing "${skillName}" in ${skillsRel}`,
          `Rule references .agents/skills/${skillName}/SKILL.md which is not shipped by templates/skills.ts`,
        );
      }
    }
  }

  // 8. Checker rule profiles parity (every non-guard rule ID MUST map to correctness or taste)
  const typesRel = "packages/checker/src/types.ts";
  const typesSrc = readText(typesRel);

  const defaultProfileMatch = /export const DEFAULT_CHECKER_PROFILE\b[^=]*=\s*"([^"]+)"/.exec(
    typesSrc,
  );
  const actualDefaultProfile = defaultProfileMatch ? defaultProfileMatch[1] : null;
  if (actualDefaultProfile !== manifest.defaultCheckerProfile) {
    recordMismatch(
      "checker-profiles",
      typesRel,
      `DEFAULT_CHECKER_PROFILE="${manifest.defaultCheckerProfile}"`,
      `DEFAULT_CHECKER_PROFILE="${actualDefaultProfile}"`,
      "DEFAULT_CHECKER_PROFILE does not match manifest.defaultCheckerProfile",
    );
  }

  const ruleProfilesBlockMatch =
    /export const RULE_PROFILES(?:\s*:\s*[^=]+)?\s*=\s*\{([\s\S]*?)\};/.exec(typesSrc);
  const profileMap = new Map();
  if (!ruleProfilesBlockMatch) {
    recordMismatch(
      "checker-profiles",
      typesRel,
      "RULE_PROFILES map",
      "missing",
      "Could not find exported RULE_PROFILES map in packages/checker/src/types.ts",
    );
  } else {
    const entryRe = /"([^"]+)"\s*:\s*"([^"]+)"/g;
    let em;
    while ((em = entryRe.exec(ruleProfilesBlockMatch[1])) !== null) {
      profileMap.set(em[1], em[2]);
    }
  }

  const validProfiles = new Set(manifest.checkerProfiles);
  const discoveredRules = new Set();
  const nonGuardRuleRe = /"((?:color|type|motion|surface)\/[a-z0-9-]+)"/g;

  for (const fileName of ruleFiles) {
    const relRulePath = `packages/checker/src/rules/${fileName}`;
    const src = readText(relRulePath);
    if (fileName === "shadcn-guard.ts") {
      // Ensure guard fallback file does not accidentally emit non-guard rules
      let gm;
      while ((gm = nonGuardRuleRe.exec(src)) !== null) {
        recordMismatch(
          "checker-profiles",
          relRulePath,
          "guard/* rule IDs only",
          gm[1],
          `Unexpected non-guard rule ID "${gm[1]}" in shadcn-guard.ts`,
        );
      }
      continue;
    }

    let rm;
    while ((rm = nonGuardRuleRe.exec(src)) !== null) {
      const ruleId = rm[1];
      discoveredRules.add(ruleId);
      const assigned = profileMap.get(ruleId);
      if (!assigned) {
        recordMismatch(
          "checker-profiles",
          relRulePath,
          `rule "${ruleId}" mapped in ${typesRel} RULE_PROFILES`,
          "unmapped",
          `Rule "${ruleId}" is missing from RULE_PROFILES`,
        );
      } else if (!validProfiles.has(assigned)) {
        recordMismatch(
          "checker-profiles",
          typesRel,
          `one of [${manifest.checkerProfiles.join(", ")}]`,
          `"${assigned}"`,
          `Rule "${ruleId}" has invalid profile "${assigned}"`,
        );
      }
    }
  }

  for (const mappedRule of profileMap.keys()) {
    if (!discoveredRules.has(mappedRule)) {
      recordMismatch(
        "checker-profiles",
        typesRel,
        `rule "${mappedRule}" emitted in packages/checker/src/rules/`,
        "stale/unemitted key in RULE_PROFILES",
        `RULE_PROFILES contains "${mappedRule}" which was not found in any rule file`,
      );
    }
  }

  // 9. Generated CSS raw + gzip byte budgets (fail on bloat regression)
  const cssBudgets = [
    {
      preset: "preset-neutral.json",
      relPath: "packages/registry/dist/ds/preset-neutral.json",
      maxTotalRaw: 51000,
      maxTotalGzip: 9500,
      files: {
        "styles/color/color.generated.css": { maxRaw: 22500, maxGzip: 2500 },
        "styles/type/type.generated.css": { maxRaw: 11000, maxGzip: 2200 },
      },
    },
    {
      preset: "preset-editorial.json",
      relPath: "packages/registry/dist/ds/preset-editorial.json",
      maxTotalRaw: 42000,
      maxTotalGzip: 9000,
      files: {
        "styles/color/color.generated.css": { maxRaw: 13200, maxGzip: 2000 },
        "styles/type/type.generated.css": { maxRaw: 11000, maxGzip: 2200 },
      },
    },
  ];

  const budgetReportLines = [];
  for (const budget of cssBudgets) {
    const absPath = join(REPO_ROOT, budget.relPath);
    if (!existsSync(absPath)) {
      recordMismatch(
        "css-byte-budget",
        budget.relPath,
        "built registry preset JSON (run pnpm registry:build)",
        "missing",
        `Cannot enforce CSS byte budgets because ${budget.relPath} does not exist`,
      );
      continue;
    }

    const payload = JSON.parse(readText(budget.relPath));
    let totalRaw = 0;
    let totalGzip = 0;
    const perFileSummary = [];

    for (const file of payload.files ?? []) {
      if (typeof file.path !== "string" || !file.path.endsWith(".css")) continue;
      const buf = Buffer.from(file.content ?? "", "utf8");
      const raw = buf.length;
      const gzip = gzipSync(buf).length;
      totalRaw += raw;
      totalGzip += gzip;

      const fileLimit = budget.files[file.path];
      if (fileLimit) {
        perFileSummary.push(`${file.path}: ${raw} B raw / ${gzip} B gzip`);
        if (raw > fileLimit.maxRaw) {
          recordMismatch(
            "css-byte-budget",
            `${budget.relPath}:${file.path}`,
            `<= ${fileLimit.maxRaw} B raw`,
            `${raw} B raw`,
            `Generated CSS exceeded raw byte budget by ${raw - fileLimit.maxRaw} B`,
          );
        }
        if (gzip > fileLimit.maxGzip) {
          recordMismatch(
            "css-byte-budget",
            `${budget.relPath}:${file.path}`,
            `<= ${fileLimit.maxGzip} B gzip`,
            `${gzip} B gzip`,
            `Generated CSS exceeded gzip byte budget by ${gzip - fileLimit.maxGzip} B`,
          );
        }
      }
    }

    if (totalRaw > budget.maxTotalRaw) {
      recordMismatch(
        "css-byte-budget",
        budget.relPath,
        `<= ${budget.maxTotalRaw} B total raw CSS`,
        `${totalRaw} B total raw CSS`,
        `Total preset CSS exceeded raw byte budget by ${totalRaw - budget.maxTotalRaw} B`,
      );
    }
    if (totalGzip > budget.maxTotalGzip) {
      recordMismatch(
        "css-byte-budget",
        budget.relPath,
        `<= ${budget.maxTotalGzip} B total gzip CSS`,
        `${totalGzip} B total gzip CSS`,
        `Total preset CSS exceeded gzip byte budget by ${totalGzip - budget.maxTotalGzip} B`,
      );
    }

    budgetReportLines.push(
      `  ${budget.preset}: total ${totalRaw} B raw / ${totalGzip} B gzip (budget: ${budget.maxTotalRaw} B / ${budget.maxTotalGzip} B) [${perFileSummary.join(" | ")}]`,
    );
  }

  if (budgetReportLines.length > 0) {
    process.stdout.write(`CSS byte budgets:\n${budgetReportLines.join("\n")}\n`);
  }

  if (mismatches.length === 0) {
    process.stdout.write(`Parity check passed: 0 mismatches against ${manifestRelPath}.\n`);
    return;
  }

  const header = `Parity check found ${mismatches.length} mismatch(es) against ${manifestRelPath}${REPORT_MODE ? " (report mode — exiting 0)" : ""}:\n`;
  const writer = REPORT_MODE ? process.stdout : process.stderr;
  writer.write(header);
  for (let i = 0; i < mismatches.length; i += 1) {
    const m = mismatches[i];
    writer.write(
      `  ${i + 1}. [${m.area}] ${m.file}\n     expected: ${m.expected}\n     actual:   ${m.actual}\n     detail:   ${m.detail}\n`,
    );
  }

  if (!REPORT_MODE) {
    process.exit(1);
  }
}

main();
