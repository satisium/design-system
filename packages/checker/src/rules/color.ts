import { resolveMatchedScopes, type ColorSidecarContract } from "../contracts.js";
import { isIgnoredLine } from "../lexer.js";
import {
  getRuleProfile,
  type LexedFile,
  type Violation,
  type ViolationSeverity,
} from "../types.js";
import {
  isBrandMarkPath,
  isModulesShowcasePath,
  isPrimitiveUiPath,
  parseTailwindToken,
} from "./helpers.js";

export const RAW_COLOR_LITERAL_RE = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|oklch)\s*\(/i;

export const TW_DEFAULT_PALETTE_RE =
  /^(?:bg|text|border|ring|outline|fill|stroke|from|via|to|decoration|divide|placeholder|accent|caret|shadow)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}(?:\/\d+)?$/;

export const TW_ARBITRARY_COLOR_RE =
  /^(?:bg|text|border|ring|outline|fill|stroke|from|via|to|decoration|divide|placeholder|accent|caret)-\[(?:#|rgba?\(|hsla?\(|oklch\(|lab\(|lch\(|color\().*\]$/i;

export const TW_BARE_BW_OPAQUE_RE = /^(?:bg|text|border|ring|fill|stroke)-(?:white|black)$/;
export const TW_BARE_BW_SCRIM_RE = /^(?:bg|text|border|ring|fill|stroke)-(?:white|black)\/\d+$/;
export const TW_BRAND_COLOR_RE = /^(?:text|bg|border|ring|fill|stroke)-brand(?:\/.+)?$/;
const INTERACTIVE_VARIANT_RE =
  /^(?:hover|focus|focus-visible|focus-within|active|group-hover|group-focus|data-.+|aria-.+)$/;

const CSS_COLOR_PROPERTIES = new Set([
  "color",
  "background",
  "background-color",
  "background-image",
  "border",
  "border-color",
  "border-top",
  "border-right",
  "border-bottom",
  "border-left",
  "border-top-color",
  "border-right-color",
  "border-bottom-color",
  "border-left-color",
  "outline",
  "outline-color",
  "fill",
  "stroke",
  "caret-color",
  "accent-color",
  "text-decoration-color",
  "box-shadow",
]);

const INLINE_COLOR_PROPERTIES = new Set([
  "color",
  "background",
  "backgroundColor",
  "background-color",
  "backgroundImage",
  "background-image",
  "border",
  "borderColor",
  "border-color",
  "borderTopColor",
  "borderRightColor",
  "borderBottomColor",
  "borderLeftColor",
  "outlineColor",
  "outline-color",
  "fill",
  "stroke",
  "caretColor",
  "accentColor",
  "textDecorationColor",
]);

const NON_COLOR_TEXT_UTILITIES = new Set([
  "text-left",
  "text-center",
  "text-right",
  "text-justify",
  "text-start",
  "text-end",
  "text-wrap",
  "text-nowrap",
  "text-balance",
  "text-pretty",
  "text-ellipsis",
  "text-clip",
  "text-xs",
  "text-sm",
  "text-base",
  "text-lg",
  "text-xl",
  "text-2xl",
  "text-3xl",
  "text-4xl",
  "text-5xl",
  "text-6xl",
  "text-7xl",
  "text-8xl",
  "text-9xl",
]);

const NON_COLOR_BORDER_RE =
  /^border-(?:0|2|4|8|x|y|t|r|b|l|s|e|solid|dashed|dotted|double|hidden|none|collapse|separate)(?:-\d+)?$/;
const NON_COLOR_BG_RE =
  /^bg-(?:none|auto|cover|contain|fixed|local|scroll|clip-|origin-|repeat|no-repeat|center|top|bottom|left|right|gradient-|linear-|radial-|conic-)/;
const COLOR_UTILITY_PREFIX_RE =
  /^(?:bg|text|border|ring|outline|fill|stroke|from|via|to|decoration|divide|placeholder|accent|caret)-/;

export function isTailwindColorUtility(base: string): boolean {
  if (!COLOR_UTILITY_PREFIX_RE.test(base)) return false;
  if (NON_COLOR_TEXT_UTILITIES.has(base)) return false;
  if (NON_COLOR_BORDER_RE.test(base)) return false;
  if (NON_COLOR_BG_RE.test(base)) return false;
  if (/^ring-(?:0|1|2|4|8|inset)$/.test(base)) return false;
  if (/^outline-(?:0|1|2|4|8|none|dashed|dotted|double|offset-)/.test(base)) return false;
  if (/^stroke-(?:0|1|2)$/.test(base)) return false;
  if (/^divide-(?:x|y|solid|dashed|dotted|double|none)/.test(base)) return false;
  if (
    /^decoration-(?:solid|double|dotted|dashed|wavy|auto|from-font|clone|slice|\d+)$/.test(base)
  ) {
    return false;
  }
  return true;
}

export interface ColorRuleOptions {
  readonly contract: ColorSidecarContract;
  readonly tailwindActive: boolean;
}

/** Evaluates Color Engine v1.6 rules against a single lexed file. */
export function checkColorRules(
  lexed: LexedFile,
  relPath: string,
  options: ColorRuleOptions,
): Violation[] {
  const violations: Violation[] = [];
  const { contract, tailwindActive } = options;

  const push = (
    line: number,
    rule: string,
    message: string,
    severity: ViolationSeverity = "error",
    suggestion?: string,
  ): void => {
    if (isIgnoredLine(lexed.ignoreDirectives, "color", line)) return;
    violations.push({
      filePath: relPath,
      line,
      column: 1,
      endLine: line,
      socket: "color",
      rule,
      profile: getRuleProfile(rule),
      severity,
      message,
      ...(suggestion !== undefined ? { suggestion } : {}),
    });
  };

  // 1. Host @layer ordering check
  for (const stmt of lexed.cssLayers) {
    const baseIdx = stmt.layers.indexOf("color.base");
    const compIdx = stmt.layers.indexOf("components");
    const safetyIdx = stmt.layers.indexOf("color.safety");
    if (safetyIdx !== -1 && compIdx !== -1 && safetyIdx < compIdx) {
      push(
        stmt.line,
        "color/layer-order",
        '@layer order violation: "color.safety" must be declared after "components".',
      );
    }
    if (safetyIdx !== -1 && baseIdx !== -1 && safetyIdx < baseIdx) {
      push(
        stmt.line,
        "color/layer-order",
        '@layer order violation: "color.safety" must be declared after "color.base".',
      );
    }
  }

  // 2. Core CSS raw color literal ban
  for (const decl of lexed.cssDeclarations) {
    if (
      (CSS_COLOR_PROPERTIES.has(decl.property) || decl.property.startsWith("--")) &&
      RAW_COLOR_LITERAL_RE.test(decl.value)
    ) {
      push(
        decl.line,
        "color/raw-literal",
        `Raw color literal in "${decl.property}: ${decl.value}". Use a semantic CSS variable (e.g. var(--card)).`,
      );
    }
  }

  // 3. Core inline style raw color literal ban
  for (const style of lexed.inlineStyles) {
    if (INLINE_COLOR_PROPERTIES.has(style.property) && RAW_COLOR_LITERAL_RE.test(style.value)) {
      push(
        style.line,
        "color/raw-inline-style",
        `Raw color literal in inline style "${style.property}: ${style.value}". Use a semantic CSS variable.`,
      );
    }
  }

  // 4. Opt-in Tailwind v4 color rules
  if (tailwindActive) {
    const isPrimitiveUi = isPrimitiveUiPath(relPath);
    const isModulesShowcase = isModulesShowcasePath(relPath);
    const isBrandMark = isBrandMarkPath(relPath);

    for (const cls of lexed.classTokens) {
      const parsed = parseTailwindToken(cls.token);
      if (TW_DEFAULT_PALETTE_RE.test(parsed.base)) {
        push(
          cls.line,
          "color/unregistered-palette",
          `Unregistered Tailwind color palette "${cls.token}". Use semantic color tokens instead.`,
          "warning",
          "Replace with a semantic token such as bg-card, text-muted-foreground, or bg-primary.",
        );
        continue;
      }
      if (TW_ARBITRARY_COLOR_RE.test(parsed.base)) {
        push(
          cls.line,
          "color/arbitrary-bracket",
          `Arbitrary color bracket "${cls.token}". Use registered semantic color tokens instead.`,
        );
        continue;
      }
      if (TW_BARE_BW_OPAQUE_RE.test(parsed.base)) {
        push(
          cls.line,
          "color/bare-black-white",
          `Bare opaque utility "${cls.token}". Use semantic tokens (bg-background, text-foreground, bg-card).`,
        );
        continue;
      }
      if (!contract.allowBlackWhiteScrims && TW_BARE_BW_SCRIM_RE.test(parsed.base)) {
        push(
          cls.line,
          "color/bare-black-white",
          `Black/white scrim "${cls.token}" is disabled (allowBlackWhiteScrims: false).`,
        );
        continue;
      }
      if (
        !isPrimitiveUi &&
        !isModulesShowcase &&
        !isBrandMark &&
        TW_BRAND_COLOR_RE.test(parsed.base)
      ) {
        push(
          cls.line,
          "color/no-brand-on-generic-ui",
          `Avoid "${cls.token}" on generic UI controls; reserve "brand" tokens for logos/brand marks and use "primary" or "foreground" — see .agents/skills/color/SKILL.md §5.`,
        );
        continue;
      }
      if (parsed.variants.includes("dark") && isTailwindColorUtility(parsed.base)) {
        push(
          cls.line,
          "color/manual-dark-override",
          `Manual dark:* color override "${cls.token}". Semantic tokens adapt automatically across modes; use data-color-mode="invert" for local inversion.`,
        );
      }
    }

    for (const group of lexed.classGroups) {
      if (!isPrimitiveUi && !isModulesShowcase) {
        const fgByVariant = new Map<string, number>();
        const bgByVariant = new Map<string, number>();
        for (const tok of group.tokens) {
          const parsed = parseTailwindToken(tok.token);
          const vKey = parsed.variants.join(":");
          if (parsed.base === "bg-foreground" && !fgByVariant.has(vKey)) {
            fgByVariant.set(vKey, tok.line);
          } else if (parsed.base === "text-background" && !bgByVariant.has(vKey)) {
            bgByVariant.set(vKey, tok.line);
          }
        }
        for (const [vKey, fgLine] of fgByVariant.entries()) {
          if (bgByVariant.has(vKey)) {
            push(
              fgLine,
              "color/no-foreground-cta-swap",
              'Do not pair "bg-foreground text-background" on interactive controls/CTAs; use "bg-primary text-primary-foreground" or "data-color-mode=\\"invert\\"" — see .agents/rules/design.md §3.',
            );
            break;
          }
        }
      }

      const bgSurfaceTokens: Array<{
        base: "bg-background" | "bg-card";
        line: number;
        raw: string;
        interactive: boolean;
      }> = [];
      for (const tok of group.tokens) {
        const parsed = parseTailwindToken(tok.token);
        if (parsed.base === "bg-background" || parsed.base === "bg-card") {
          bgSurfaceTokens.push({
            base: parsed.base,
            line: tok.line,
            raw: tok.token,
            interactive: parsed.variants.some((v) => INTERACTIVE_VARIANT_RE.test(v)),
          });
        }
      }
      const bgBase = bgSurfaceTokens.find((t) => t.base === "bg-background");
      const cardBase = bgSurfaceTokens.find((t) => t.base === "bg-card");
      if (bgBase && cardBase && (bgBase.interactive || cardBase.interactive)) {
        const flagged = cardBase.interactive ? cardBase : bgBase;
        const resting = flagged === cardBase ? bgBase : cardBase;
        push(
          flagged.line,
          "color/no-equal-luminance-nest",
          `Equal-luminance surface shift "${flagged.raw}" over "${resting.raw}" lacks visual step contrast; use "bg-muted" or "bg-secondary" — see .agents/skills/color/SKILL.md §2.`,
        );
      }
    }
  }

  // 5. Cross-Scope paths guard for exclusive tokens
  const ownedScopes = resolveMatchedScopes(relPath, contract.scopes);
  if (ownedScopes.length > 0) {
    const ownedSet = new Set(ownedScopes);
    const foreignTokens = new Map<string, string>();
    for (const [scopeName, scopeCfg] of Object.entries(contract.scopes)) {
      if (ownedSet.has(scopeName)) continue;
      for (const tok of scopeCfg.exclusiveTokens) {
        foreignTokens.set(tok, scopeName);
      }
    }

    if (foreignTokens.size > 0) {
      for (const ref of lexed.cssVarRefs) {
        const bare = ref.name.startsWith("--") ? ref.name.slice(2) : ref.name;
        const owner = foreignTokens.get(bare);
        if (owner) {
          push(
            ref.line,
            "color/cross-scope-token",
            `Cross-Scope Token Violation: "${ref.name}" belongs exclusively to scope "${owner}" and cannot be used inside "${ownedScopes.join(", ")}" path "${relPath}".`,
          );
        }
      }

      for (const cls of lexed.classTokens) {
        const parsed = parseTailwindToken(cls.token);
        const strippedOpacity = parsed.base.split("/")[0] ?? parsed.base;
        for (const [tok, owner] of foreignTokens.entries()) {
          if (
            strippedOpacity.endsWith(`-${tok}`) &&
            COLOR_UTILITY_PREFIX_RE.test(strippedOpacity)
          ) {
            push(
              cls.line,
              "color/cross-scope-token",
              `Cross-Scope Token Violation: "${cls.token}" uses token "${tok}" exclusive to scope "${owner}".`,
            );
          }
        }
      }
    }
  }

  return violations;
}
