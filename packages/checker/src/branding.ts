/** Centralized registry and guard branding constants (zero runtime dependencies). */
export const REGISTRY_NAME = "satisium" as const;
export const REGISTRY_HOMEPAGE = "https://satisium.com" as const;
export const GUARD_PACKAGE_SPEC = "@satisium/guard" as const;
export const GUARD_UPGRADE_HINT = `npx shadcn@latest add ${GUARD_PACKAGE_SPEC}` as const;
