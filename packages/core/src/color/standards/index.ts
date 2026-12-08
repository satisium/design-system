import { DesignSystemError } from "../../shared/types.js";
import type { BuiltInColorStandard, StandardContract } from "../types.js";
import { MINIMAL_STANDARD } from "./minimal.js";
import { SHADCN_STANDARD } from "./shadcn.js";

export { MINIMAL_STANDARD } from "./minimal.js";
export { SHADCN_STANDARD } from "./shadcn.js";

export const NONE_STANDARD: StandardContract = {
  name: "none",
  requiredTokens: [],
  contrastPairs: [],
} as const;

export const STANDARDS_REGISTRY: Readonly<Record<BuiltInColorStandard, StandardContract>> = {
  shadcn: SHADCN_STANDARD,
  minimal: MINIMAL_STANDARD,
  none: NONE_STANDARD,
};

/** Resolves a built-in standard name or validates an inline custom StandardContract. */
export function resolveColorStandard(
  standard: BuiltInColorStandard | StandardContract | undefined,
): StandardContract {
  if (standard === undefined) {
    return NONE_STANDARD;
  }
  if (typeof standard === "string") {
    const found = STANDARDS_REGISTRY[standard];
    if (!found) {
      throw new DesignSystemError(
        "UNKNOWN_COLOR_STANDARD",
        `Unknown color standard "${String(standard)}". Expected "shadcn", "minimal", "none", or a StandardContract object.`,
        "standard",
      );
    }
    return found;
  }
  if (
    typeof standard.name !== "string" ||
    standard.name.trim().length === 0 ||
    !Array.isArray(standard.requiredTokens)
  ) {
    throw new DesignSystemError(
      "INVALID_COLOR_STANDARD",
      "Custom color standard must provide a non-empty name and a requiredTokens array.",
      "standard",
    );
  }
  return standard;
}
