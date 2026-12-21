export const CONTRACT_VERSION = 1 as const;

export const SURFACE_SPEC_VERSION = "1.3" as const;

export const SURFACE_V2_SPEC_VERSION = "2.0" as const;

export const TYPESET_SPEC_VERSION = "1.0" as const;

export const COLOR_SPEC_VERSION = "1.6" as const;

export const TYPE_SPEC_VERSION = "1.9" as const;

export const MOTION_SPEC_VERSION = "1.7" as const;

export const CANONICAL_CASCADE_LAYERS = [
  "theme",
  "base",
  "surface",
  "color.base",
  "type.base",
  "type.role",
  "motion.base",
  "components",
  "color.safety",
  "type.safety",
  "motion.safety",
  "utilities",
] as const;

export const CANONICAL_LAYER_DECLARATION = `@layer ${CANONICAL_CASCADE_LAYERS.join(", ")};`;

export const RESERVED_HTML_ATTRIBUTES = {
  color: {
    attributes: ["data-color-scope", "data-color-mode"],
    rootInterop: [".{mode}", '[data-theme="{mode}"]'],
    validValues: ["<configured scopes>", '<configured 1..N modes> | "invert"'],
  },
  type: {
    attributes: [
      "data-type-scope",
      "data-type-role",
      "data-type-container",
      "data-type-ugc",
      "data-type-ignore",
      "data-type-resume",
      "data-type-truncate",
    ],
    validValues: ["<configured scopes>", "<configured roles>", "boolean attributes"],
  },
  motion: {
    attributes: [
      "data-motion-scope",
      "data-motion-adapter",
      "data-motion-discrete",
      "data-motion-hero",
    ],
    validValues: ["<configured scopes>", '"surface" | "overlay"', "boolean attributes"],
  },
} as const;
