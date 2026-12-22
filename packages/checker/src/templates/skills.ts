export type DesignSkillName =
  "design-contract" | "color" | "typography" | "motion" | "surface" | "ui-port";

export type CliSkillName = "design-authoring";

export const CANONICAL_VERIFY_CMD = "node scripts/check-design-contract.mjs" as const;

export interface DesignSkillTemplate<TName extends string = DesignSkillName> {
  readonly name: TName;
  readonly targetPath: string;
  readonly content: string;
}

const MANIFEST_HEADER_DIRECTIVE =
  "Read lines 1–15 manifest header only; never load a full `.generated.css` file.";

const DESIGN_CONTRACT_SKILL = `---
name: design-contract
description: Always activate before building, editing, or reviewing UI styles, components, layouts, themes, typography, or animations.
---

Before editing any UI code in this repository:

1. Check which sockets are installed by inspecting the Contract Manifest and companion machine-readable sidecar (\`*.contract.json\`) under \`styles/\` or \`src/styles/\`. ${MANIFEST_HEADER_DIRECTIVE}
   - \`color/color.generated.css\` & \`color/color.contract.json\`
   - \`type/type.generated.css\` & \`type/type.contract.json\`
   - \`motion/motion.generated.css\` & \`motion/motion.contract.json\`
   - \`surface/surface.generated.css\` & \`surface/surface.contract.json\`
2. Never hand-edit compiled \`*.generated.*\` or \`*.contract.json\` files directly; change tokens by editing source \`*.config.ts\` files and recompiling, or by swapping a preset pack through the registry.
3. Follow the installed socket skills (\`color\`, \`typography\`, \`motion\`, \`surface\`, \`ui-port\`) strictly. Never invent raw color literals, unregistered Tailwind palettes, arbitrary size/spacing/surface brackets, raw timing utilities, or inline magic spring numbers.
4. Keep long-form Markdown/MDX prose quarantined inside \`.typeset\` and wrap interactive UI islands inside prose with \`data-type-resume\`.
5. Respect scope boundaries (\`data-color-scope\`, \`data-type-scope\`, \`data-motion-scope\`) and never import or apply foreign-scope exclusive tokens, roles, attributes, or presets.
6. After editing UI files, run \`${CANONICAL_VERIFY_CMD}\` and resolve every reported violation before finishing.
`;

const COLOR_SKILL = `---
name: color
description: Always activate when styling backgrounds, text colors, borders, themes, dark/multi-mode panels, or inverted surfaces.
---

Before adding or editing any color styling:

1. Inspect \`styles/color/color.generated.css\` (or \`src/styles/color/color.generated.css\`) and \`color.contract.json\` for registered tokens, modes, and scopes. ${MANIFEST_HEADER_DIRECTIVE}
2. Use ONLY registered semantic CSS variables (\`var(--card)\`, \`var(--muted-foreground)\`) or their mapped Tailwind classes (\`bg-card\`, \`text-muted-foreground\`, \`border-border\`).
3. Never write raw \`#hex\`, \`rgb()\`, \`hsl()\`, or \`oklch()\` literals, unregistered Tailwind color palettes (\`bg-zinc-*\`, \`text-slate-*\`), arbitrary brackets (\`bg-[#...]\`), bare opaque \`bg-white\`/\`text-black\`, or manual \`dark:*\` color overrides (e.g., \`dark:bg-card\`).
4. To invert a surface or switch themes locally, apply \`data-color-mode="invert"\` or a registered mode from the Manifest (\`data-color-mode="sepia" | "dark" | "dim"\`). Never duplicate styles with \`dark:*\` modifiers.
5. Respect scope boundaries strictly: never use \`Scope "landing" ONLY\` tokens (\`hero-glow\`) inside App UI (\`src/app/(app)/**\`, \`src/components/app/**\`) or \`Scope "app" ONLY\` tokens (\`rail-bg\`) inside Marketing pages.
6. After editing UI files, run \`${CANONICAL_VERIFY_CMD}\` and fix every reported violation before finishing.
`;

const TYPOGRAPHY_SKILL = `---
name: typography
description: Always activate when authoring UI headings, body copy, labels, font scales, or embedding Markdown prose.
---

Before adding or editing any typography styling:

1. Inspect \`styles/type/type.generated.css\` (or \`src/styles/type/type.generated.css\`) and \`type.contract.json\` for registered roles and scopes. ${MANIFEST_HEADER_DIRECTIVE}
2. Semantic UI HTML first: use bare \`<h1>\`–\`<h6>\`, \`<p>\`, \`<small>\`, and \`<code>\` without size, leading, or tracking utilities.
3. For compact UI chrome or when visual hierarchy differs from HTML outline (e.g., an \`<h2>\` styled as an eyebrow), apply a registered \`data-type-role\` from the Manifest (\`title-sm\`, \`body-sm\`, \`body-xs\`, \`mono-sm\`, \`label\`, \`caption\`, \`eyebrow\`).
4. Keep Markdown prose strictly separate: wrap long-form articles, docs, and MDX output in \`.typeset\` (handled by the dedicated prose stylesheet; never annotate Markdown prose with UI \`data-type-role\` attributes). When slotting an interactive UI component inside \`.typeset\`, wrap that component in \`data-type-resume\`.
5. Never write raw \`font-size\`, \`line-height\`, \`letter-spacing\`, or Tailwind sizing classes (\`text-xs\`..\`text-9xl\`, \`text-[...]\`, \`leading-*\`, \`tracking-*\`). Color, alignment, wrapping, and truncation utilities (\`text-muted-foreground\`, \`text-center\`, \`text-balance\`, \`truncate\`, \`line-clamp-*\`) are permitted.
6. Wrap untrusted user-generated text in \`data-type-ugc\`, and never use \`Scope "landing" ONLY\` roles (\`heroDisplay\`) inside App UI or \`Scope "app" ONLY\` roles (\`kpi\`) inside Marketing pages.
7. After editing UI files, run \`${CANONICAL_VERIFY_CMD}\` and fix every reported violation before finishing.
`;

const MOTION_SKILL = `---
name: motion
description: Always activate when adding transitions, hover/press interactions, popovers, drawers, modals, or scroll/hero animations.
---

Before adding or editing any motion or animation:

1. Inspect \`styles/motion/motion.generated.css\` (or \`src/styles/motion/motion.generated.css\`) and \`motion.contract.json\` for registered utilities, adapters, and presets. ${MANIFEST_HEADER_DIRECTIVE}
2. Silence is default: do not animate static layouts, headings, or containers without functional purpose.
3. CSS first (~80% of UI): use registered atomic utilities (\`motion-instant\`, \`motion-micro\`, \`motion-press\`, \`motion-spring-snappy\`) or \`data-motion-adapter="surface | overlay"\` for Radix/Popover overlays. \`motion-press\` composes cleanly with \`motion-micro\` and \`motion-spring-*\`.
4. JS physics (interruptible gestures, unmount choreography, \`layoutId\`): import from \`styles/motion/motion.generated.ts\` (or \`src/styles/motion/motion.generated.ts\`: \`motionPresets.surface("bottom", { style })\`, \`motionPresets.drawer("right")\`, \`motionPresets.overlay\`, \`getMotionPresets("landing")\`, \`motionSprings.snappy\`, \`staggerDelay\`). Runtime targets are \`motion/react\`, CSS, and WAAPI (GSAP helpers are intentionally deferred). Ensure root wraps \`<MotionConfig reducedMotion="user">\`.
5. Never write \`transition-all\`, \`transition: all\`, raw \`duration-*\` / \`ease-*\`, arbitrary timing brackets (\`duration-[...]\`), layout animations (\`width\`, \`height\`, \`top\`, \`left\`, \`margin\`, \`padding\`), inline magic spring numbers (\`stiffness: 350\`), or \`0.001ms !important\` resets.
6. Respect scope boundaries strictly: never use \`data-motion-hero\` or \`motionLandingPresets.reveal\` inside App UI (\`src/app/(app)/**\`, \`src/components/app/**\`). Above-the-fold hero entries must use CSS-only \`data-motion-hero\` (never JS \`opacity: 0\` initial state).
7. After editing UI files, run \`${CANONICAL_VERIFY_CMD}\` and fix every reported violation before finishing.
`;

const SURFACE_SKILL = `---
name: surface
description: Always activate when styling shapes, corner radii, borders, elevation/drop-shadows, glass/backdrop blur, z-index stacking, or panel spacing.
---

Before adding or editing any surface geometry, elevation, blur, or stacking:

1. Read \`design-system/surface.config.ts\`, \`styles/surface/surface.generated.css\` (or \`src/styles/surface/surface.generated.css\`), and \`surface.contract.json\` for enabled modules, elevation mode, border policy, and registered \`.surface-*\` utilities. ${MANIFEST_HEADER_DIRECTIVE}
2. Follow the configured border policy (\`borders.default\` in \`surface.contract.json\`): separate surfaces with tonal contrast rather than border strokes; annotate intentional structural or a11y borders with \`// surface-engine-ignore: <reason>\`.
3. Follow the configured elevation mode: never use disabled box-shadow utilities, arbitrary \`shadow-[...]\` brackets, or manual \`dark:drop-shadow-none\` overrides. Use registered \`.surface-drop-*\` (or custom \`--surface-shadow-*\`) tokens for floating surfaces, and \`// surface-engine-ignore: <reason>\` only for intentional always-on optical shadows.
4. Keep corner radii on the derived \`--surface-radius-*\` ladder (\`rounded-*\`) and maintain concentric outer/inner proportions (\`inner = outer - padding\`). Never write \`rounded-[*]\` brackets or use \`rounded-full\` on buttons, badges, or cards (true circles, dots, spinners, and scrollbar thumbs only).
5. Use registered \`.surface-glass-*\`, \`.progressive-blur-*\`, and \`.surface-z-*\` utilities (plus native Tailwind grid/spacing) instead of raw \`backdrop-blur-*\`, arbitrary \`z-[...]\`, or spacing brackets (\`p-[*]\`, \`gap-[*]\`).
6. After editing UI files, run \`${CANONICAL_VERIFY_CMD}\` and fix every reported violation before finishing.
`;

const UI_PORT_SKILL = `---
name: ui-port
description: Always activate when pasting or adapting external UI components (shadcn/ui, Base UI, Magic UI, Origin UI, Aceternity UI) into this repository.
---

When porting any external UI component into this repository:

1. ${MANIFEST_HEADER_DIRECTIVE}
2. Replace raw color literals, default Tailwind palettes (\`bg-zinc-*\`, \`text-neutral-*\`), bare opaque \`bg-white\`/\`text-black\`, and manual \`dark:*\` color overrides with semantic color tokens from \`color.generated.css\`.
3. Replace raw typography utilities (\`text-xs\`..\`text-9xl\`, \`text-[...]\`, \`leading-*\`, \`tracking-*\`, \`font-mono\`) with bare semantic UI tags or Compact App Micro-Scale \`data-type-role\` attributes from \`type.generated.css\`. Keep alignment, color, wrapping, and truncation utilities intact.
4. Replace \`transition-all\`, raw \`duration-*\`/\`ease-*\`, and layout transitions with composable \`.motion-instant\`, \`.motion-micro\`, \`.motion-press\`, \`.motion-spring-*\`, or \`data-motion-adapter="surface | overlay"\`. Replace inline Framer Motion spring tuples with imports from \`motion.generated.ts\`.
5. Replace arbitrary spacing and surface brackets (\`p-[...]\`, \`gap-[...]\`, \`rounded-[...]\`, \`shadow-[...]\`) with standard scale and \`surface.generated.css\` tokens.
6. Run \`${CANONICAL_VERIFY_CMD}\` in a loop and fix every reported violation until it exits with 0 violations.
`;

const DESIGN_AUTHORING_SKILL = `---
name: design-authoring
description: Author or modify source design-system/*.config.ts files and recompile generated CSS, TS, and sidecar artifacts.
---

When authoring or updating design system configuration files:

1. Edit source \`design-system/*.config.ts\` files only; never hand-edit compiled \`*.generated.*\` or \`*.contract.json\` outputs.
2. ${MANIFEST_HEADER_DIRECTIVE}
3. Keep \`color\`, \`type\`, \`motion\`, and \`surface\` configs pure and deterministic so downstream builds remain reproducible.
4. Recompile after edits and run \`${CANONICAL_VERIFY_CMD}\` to confirm zero contract violations.
`;

export const SKILL_ORDER: readonly DesignSkillName[] = [
  "design-contract",
  "color",
  "typography",
  "motion",
  "surface",
  "ui-port",
] as const;

export const SKILL_TEMPLATES: Readonly<Record<DesignSkillName, DesignSkillTemplate>> = {
  "design-contract": {
    name: "design-contract",
    targetPath: "~/.agents/skills/design-contract/SKILL.md",
    content: DESIGN_CONTRACT_SKILL,
  },
  color: {
    name: "color",
    targetPath: "~/.agents/skills/color/SKILL.md",
    content: COLOR_SKILL,
  },
  typography: {
    name: "typography",
    targetPath: "~/.agents/skills/typography/SKILL.md",
    content: TYPOGRAPHY_SKILL,
  },
  motion: {
    name: "motion",
    targetPath: "~/.agents/skills/motion/SKILL.md",
    content: MOTION_SKILL,
  },
  surface: {
    name: "surface",
    targetPath: "~/.agents/skills/surface/SKILL.md",
    content: SURFACE_SKILL,
  },
  "ui-port": {
    name: "ui-port",
    targetPath: "~/.agents/skills/ui-port/SKILL.md",
    content: UI_PORT_SKILL,
  },
};

export const CLI_SKILL_ORDER: readonly CliSkillName[] = ["design-authoring"] as const;

export const cliSkills: Readonly<Record<CliSkillName, DesignSkillTemplate<CliSkillName>>> = {
  "design-authoring": {
    name: "design-authoring",
    targetPath: "~/.agents/skills/design-authoring/SKILL.md",
    content: DESIGN_AUTHORING_SKILL,
  },
};

export function getSkillTemplate(name: DesignSkillName): DesignSkillTemplate {
  return SKILL_TEMPLATES[name];
}

export function getAllSkillTemplates(): readonly DesignSkillTemplate[] {
  return SKILL_ORDER.map((name) => SKILL_TEMPLATES[name]);
}
