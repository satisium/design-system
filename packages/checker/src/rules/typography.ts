import { resolveMatchedScopes, type TypeSidecarContract } from "../contracts.js";
import { isIgnoredLine } from "../lexer.js";
import { getRuleProfile, type LexedFile, type Violation } from "../types.js";
import { parseTailwindToken } from "./helpers.js";

const CSS_TYPE_PROPERTIES = new Set(["font-size", "line-height", "letter-spacing", "font-family"]);

const INLINE_TYPE_PROPERTIES = new Set([
  "fontSize",
  "font-size",
  "lineHeight",
  "line-height",
  "letterSpacing",
  "letter-spacing",
  "fontFamily",
  "font-family",
]);

export const TW_TEXT_SIZE_RE = /^text-(?:xs|sm|base|lg|xl|[2-9]xl)(?:\/.+)?$/;
export const TW_TEXT_ARBITRARY_SIZE_RE =
  /^text-\[(?:\d|\.|clamp\(|calc\(|min\(|max\(|length:).+\]$/i;
export const TW_LEADING_RE = /^leading-.+$/;
export const TW_LEADING_ARBITRARY_RE = /^leading-\[.+\]$/;
export const TW_TRACKING_RE = /^tracking-.+$/;
export const TW_TRACKING_ARBITRARY_RE = /^tracking-\[.+\]$/;
export const TW_FONT_FAMILY_RE = /^font-(?:sans|serif|mono)$/;

export interface TypographyRuleOptions {
  readonly contract: TypeSidecarContract;
  readonly tailwindActive: boolean;
}

/** Evaluates UI Typography Engine v1.9 rules against a single lexed file. */
export function checkTypographyRules(
  lexed: LexedFile,
  relPath: string,
  options: TypographyRuleOptions,
): Violation[] {
  const violations: Violation[] = [];
  const { contract, tailwindActive } = options;

  const push = (line: number, rule: string, message: string, suggestion?: string): void => {
    if (isIgnoredLine(lexed.ignoreDirectives, "type", line)) return;
    violations.push({
      filePath: relPath,
      line,
      column: 1,
      endLine: line,
      socket: "type",
      rule,
      profile: getRuleProfile(rule),
      severity: "error",
      message,
      ...(suggestion !== undefined ? { suggestion } : {}),
    });
  };

  // 1. Host @layer ordering check
  for (const stmt of lexed.cssLayers) {
    const baseIdx = stmt.layers.indexOf("type.base");
    const roleIdx = stmt.layers.indexOf("type.role");
    const compIdx = stmt.layers.indexOf("components");
    const safetyIdx = stmt.layers.indexOf("type.safety");
    if (baseIdx !== -1 && roleIdx !== -1 && roleIdx < baseIdx) {
      push(
        stmt.line,
        "type/layer-order",
        '@layer order violation: "type.role" must be declared after "type.base".',
      );
    }
    if (safetyIdx !== -1 && compIdx !== -1 && safetyIdx < compIdx) {
      push(
        stmt.line,
        "type/layer-order",
        '@layer order violation: "type.safety" must be declared after "components".',
      );
    }
  }

  // 2. Core CSS raw typography property ban
  for (const decl of lexed.cssDeclarations) {
    if (CSS_TYPE_PROPERTIES.has(decl.property)) {
      push(
        decl.line,
        "type/raw-css-property",
        `Raw typography declaration "${decl.property}: ${decl.value}". Use semantic UI tags or data-type-role.`,
      );
    }
  }

  // 3. Core inline style raw typography property ban
  for (const style of lexed.inlineStyles) {
    if (INLINE_TYPE_PROPERTIES.has(style.property)) {
      push(
        style.line,
        "type/raw-inline-style",
        `Raw typography inline style "${style.property}: ${style.value}". Use semantic UI tags or data-type-role.`,
      );
    }
  }

  // 4. Opt-in Tailwind v4 typography rules (color/align/wrap/truncate/line-clamp permitted)
  if (tailwindActive) {
    for (const cls of lexed.classTokens) {
      const parsed = parseTailwindToken(cls.token);
      if (TW_TEXT_SIZE_RE.test(parsed.base)) {
        push(
          cls.line,
          "type/tailwind-size-utility",
          `Raw Tailwind text size "${cls.token}". Use semantic UI HTML tags or data-type-role.`,
        );
        continue;
      }
      if (TW_TEXT_ARBITRARY_SIZE_RE.test(parsed.base)) {
        push(
          cls.line,
          "type/arbitrary-size-bracket",
          `Arbitrary text size bracket "${cls.token}". Use semantic UI HTML tags or data-type-role.`,
        );
        continue;
      }
      if (TW_LEADING_RE.test(parsed.base)) {
        push(
          cls.line,
          "type/tailwind-leading-utility",
          `Raw Tailwind leading utility "${cls.token}". Leading is owned by semantic tags and data-type-role.`,
        );
        continue;
      }
      if (TW_TRACKING_RE.test(parsed.unsignedBase)) {
        push(
          cls.line,
          "type/tailwind-tracking-utility",
          `Raw Tailwind tracking utility "${cls.token}". Tracking is owned by semantic tags and data-type-role.`,
        );
        continue;
      }
      if (TW_FONT_FAMILY_RE.test(parsed.base)) {
        push(
          cls.line,
          "type/tailwind-font-override",
          `Direct font-family override "${cls.token}". Use semantic tags or data-type-role.`,
        );
      }
    }
  }

  // 5. Cross-Scope paths guard for exclusive roles
  const ownedScopes = resolveMatchedScopes(relPath, contract.scopes);
  if (ownedScopes.length > 0) {
    const ownedSet = new Set(ownedScopes);
    const foreignRoles = new Map<string, string>();
    for (const [scopeName, scopeCfg] of Object.entries(contract.scopes)) {
      if (ownedSet.has(scopeName)) continue;
      for (const role of scopeCfg.exclusiveRoles) {
        foreignRoles.set(role, scopeName);
      }
    }

    if (foreignRoles.size > 0) {
      for (const attr of lexed.dataAttributes) {
        if (attr.name !== "data-type-role" || !attr.value) continue;
        const owner = foreignRoles.get(attr.value);
        if (owner) {
          push(
            attr.line,
            "type/cross-scope-role",
            `Cross-Scope Role Violation: data-type-role="${attr.value}" belongs exclusively to scope "${owner}" and cannot be used inside "${ownedScopes.join(", ")}" path "${relPath}".`,
          );
        }
      }
    }
  }

  return violations;
}
