import type { SurfaceSidecarContract } from "../contracts.js";
import { isIgnoredLine } from "../lexer.js";
import { getRuleProfile, type LexedFile, type Violation } from "../types.js";
import { isModulesShowcasePath, isPrimitiveUiPath, parseTailwindToken } from "./helpers.js";

export const TW_ARBITRARY_SURFACE_RE =
  /^(?:rounded(?:-(?:t|r|b|l|tl|tr|br|bl|s|e|ss|se|es|ee))?|shadow)-\[.+\]$/;
export const TW_DEAD_BOX_SHADOW_RE = /^shadow-(?:2xs|xs|sm|md|lg|xl|2xl|inner)$/;
export const TW_RAW_DROP_SHADOW_RE = /^drop-shadow-(?:xs|sm|md|lg|xl|2xl)$/;
export const TW_ARBITRARY_Z_RE = /^z-\[.+\]$/;
export const TW_RAW_Z_INDEX_RE = /^z-(?:10|20|30|40|50)$/;
export const TW_ARBITRARY_LAYOUT_BRACKET_RE = /^(?:h|w|min-h|max-h|min-w|max-w|size)-\[.+\]$/;
export const TW_RAW_BACKDROP_BLUR_RE = /^backdrop-blur-(?:xs|sm|md|lg|xl|2xl|3xl)$/;
export const TW_BORDER_CLASS_RE = /^border(?:-(?:t|r|b|l|x|y|s|e|2|4))?$/;

const PILL_BLOCKED_COMPONENTS = new Set(["Button", "Badge", "Card"]);
const LINK_BUTTON_STYLE_RE = /^(?:h-\d+|px-[3-9]|px-1\d|py-[1-9]|bg-|motion-press$|inline-flex$)/;

export interface SurfaceRuleOptions {
  readonly contract?: SurfaceSidecarContract;
}

/**
 * Evaluates Surface v1.3 (`surface.css`) and Surface v2.0 (`surface.contract.json`) rules:
 * - Always enforces `surface/arbitrary-bracket` (`rounded-[...]`, `shadow-[...]`).
 * - When a v2.0 sidecar is present, enforces `dead-box-shadow`, `manual-dark-drop-shadow`,
 *   `raw-drop-shadow`, `arbitrary-z-index`, `raw-backdrop-blur`, and `border-policy`.
 */
export function checkSurfaceRules(
  lexed: LexedFile,
  relPath: string,
  options: SurfaceRuleOptions = {},
): Violation[] {
  const violations: Violation[] = [];
  const contract = options.contract;

  const isSuppressed = (line: number): boolean =>
    isIgnoredLine(lexed.ignoreDirectives, "surface", line) ||
    isIgnoredLine(lexed.ignoreDirectives, "color", line) ||
    isIgnoredLine(lexed.ignoreDirectives, "motion", line);

  const push = (
    line: number,
    rule: string,
    message: string,
    severity: "error" | "warning" = "error",
    suggestion?: string,
  ): void => {
    if (isSuppressed(line)) return;
    violations.push({
      filePath: relPath,
      line,
      column: 1,
      endLine: line,
      socket: "surface",
      rule,
      profile: getRuleProfile(rule),
      severity,
      message,
      ...(suggestion !== undefined ? { suggestion } : {}),
    });
  };

  const hasLayers = Boolean(contract?.layers && Object.keys(contract.layers).length > 0);
  const hasGlassBlur = Boolean(contract?.glass?.blurSteps?.length);
  const deadBoxShadows =
    contract !== undefined &&
    (contract.elevation?.zeroDefaultShadows === true || contract.elevation?.mode !== "box");
  const isDropMode = contract?.elevation?.mode === "drop";
  const isDropDarkNone = isDropMode && contract?.elevation?.darkMode === "none";
  const borderDefaultNone = contract?.borders?.default === "none";
  const borderSeverity = contract?.borders?.severity ?? "warning";

  const isPrimitiveUi = isPrimitiveUiPath(relPath);
  const isModulesShowcase = isModulesShowcasePath(relPath);

  if (!isPrimitiveUi) {
    for (const line of lexed.rawSelectLines) {
      push(
        line,
        "surface/no-raw-select",
        'Raw <select> element is forbidden in app UI. Use "@/components/ui/select" (@base-ui/react) — see .agents/rules/design.md §3.',
      );
    }

    for (const group of lexed.classGroups) {
      if (!group.jsxTag) continue;
      const isDirectBlocked = PILL_BLOCKED_COMPONENTS.has(group.jsxTag);
      const isButtonLink =
        group.jsxTag === "Link" &&
        group.tokens.some((tok) => LINK_BUTTON_STYLE_RE.test(parseTailwindToken(tok.token).base));
      if (!isDirectBlocked && !isButtonLink) continue;

      for (const tok of group.tokens) {
        if (parseTailwindToken(tok.token).base === "rounded-full") {
          push(
            tok.line,
            "surface/no-pill-on-ui-primitives",
            `Avoid "rounded-full" pill shape on <${group.jsxTag}> UI primitives; use derived rounded-lg/rounded-xl radius tokens — see .agents/skills/surface/SKILL.md §4.`,
          );
        }
      }
    }
  }

  for (const cls of lexed.classTokens) {
    const parsed = parseTailwindToken(cls.token);

    if (TW_ARBITRARY_SURFACE_RE.test(parsed.base)) {
      push(
        cls.line,
        "surface/arbitrary-bracket",
        `Arbitrary surface bracket "${cls.token}". Use derived surface radius/shadow tokens instead.`,
      );
      continue;
    }

    if (!isPrimitiveUi && !isModulesShowcase && TW_ARBITRARY_LAYOUT_BRACKET_RE.test(parsed.base)) {
      push(
        cls.line,
        "surface/no-arbitrary-layout-brackets",
        `Arbitrary layout/sizing bracket "${cls.token}". Use derived scale utilities or document "// surface-engine-ignore: <reason>" — see .agents/skills/surface/SKILL.md §5.`,
      );
      continue;
    }

    if (!contract) continue;

    if (hasLayers && !isPrimitiveUi && !isModulesShowcase && TW_RAW_Z_INDEX_RE.test(parsed.base)) {
      push(
        cls.line,
        "surface/no-raw-z-index",
        `Raw Tailwind z-index "${cls.token}". Use registered surface layers (.surface-z-base, .surface-z-raised, .surface-z-sticky, .surface-z-overlay, .surface-z-popover, .surface-z-modal, .surface-z-toast, .surface-z-tooltip, .surface-z-skip) — see .agents/skills/surface/SKILL.md §5.`,
      );
      continue;
    }

    if (deadBoxShadows && TW_DEAD_BOX_SHADOW_RE.test(parsed.base)) {
      push(
        cls.line,
        "surface/dead-box-shadow",
        `Box-shadow "${cls.token}" is disabled by surface.config.ts (zeroDefaultShadows/mode).`,
      );
      continue;
    }

    if (isDropDarkNone && cls.token === "dark:drop-shadow-none") {
      push(
        cls.line,
        "surface/manual-dark-drop-shadow",
        'Manual "dark:drop-shadow-none" override. Use surface-drop-* tokens instead.',
      );
      continue;
    }

    if (isDropMode && TW_RAW_DROP_SHADOW_RE.test(parsed.base)) {
      push(
        cls.line,
        "surface/raw-drop-shadow",
        `Raw "${cls.token}". Use registered surface-drop-* tokens instead.`,
      );
      continue;
    }

    if (hasLayers && TW_ARBITRARY_Z_RE.test(parsed.base)) {
      push(
        cls.line,
        "surface/arbitrary-z-index",
        `Arbitrary z-index "${cls.token}". Use a registered surface-z-* layer token.`,
      );
      continue;
    }

    if (hasGlassBlur && TW_RAW_BACKDROP_BLUR_RE.test(parsed.base)) {
      push(
        cls.line,
        "surface/raw-backdrop-blur",
        `Raw "${cls.token}". Use a registered surface-glass-* token instead.`,
      );
      continue;
    }

    if (borderDefaultNone && TW_BORDER_CLASS_RE.test(parsed.base)) {
      push(
        cls.line,
        "surface/border-policy",
        `Border utility "${cls.token}" violates borders.default="none" (annotate with // surface-engine-ignore: <reason> if intentional).`,
        borderSeverity,
      );
    }
  }

  return violations;
}
