import type { StandardContract } from "../types.js";

export const MINIMAL_STANDARD: StandardContract = {
  name: "minimal",
  requiredTokens: [
    "background",
    "foreground",
    "muted",
    "muted-foreground",
    "accent",
    "accent-foreground",
    "border",
  ],
  contrastPairs: [
    ["foreground", "background", 4.5],
    ["muted-foreground", "background", 4.5],
    ["accent-foreground", "accent", 4.5],
  ],
} as const;
