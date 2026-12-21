# Satisium Design System

Pure W3C CSS compilers, standalone `<300ms` anti-drift verifier, local TypeScript config CLI, MIT reference presets, and static `shadcn` registry (`https://r.satisium.com/ds/*`).

Built around **Fixed Sockets, Swappable Cartridges**: consumer applications receive plain CSS, machine-readable `*.contract.json` sidecars, a zero-dependency contract verifier, and collision-free AI skills—with **zero `@satisium/*` runtime dependencies**.

## Quickstart (`shadcn` Static Registry)

Install the full 4-socket system (`surface`, `color`, `type`, `motion`) plus the verifier and 5 AI skills into any Next.js / Tailwind v4 project:

```bash
npx shadcn@latest add https://r.satisium.com/ds/system.json
```

Declare the canonical cascade layer order on line 1 of `globals.css` and import the generated CSS and Tailwind v4 bridges:

```css
@layer theme, base, surface, color.base, type.base, type.role, motion.base, components, color.safety, type.safety, motion.safety, utilities;

@import "tailwindcss";
@import "../styles/surface.css";
@import "../styles/color/color.generated.css";
@import "../styles/type/type.generated.css";
@import "../styles/motion/motion.generated.css";
@import "../styles/color/color.tailwind.css";
@import "../styles/type/type.tailwind.css";
@import "../styles/motion/motion.tailwind.css";
```

Verify design-contract compliance across your repository in `<300ms`:

```bash
node scripts/check-design-contract.mjs
```

Hot-swap a curated preset cartridge with zero JSX edits and zero script/skill overwrite prompts:

```bash
npx shadcn@latest add https://r.satisium.com/ds/preset-editorial.json --overwrite
```

## Live Registry Endpoints (`https://r.satisium.com/ds/*`)

| Endpoint                                                                 | Purpose                                                                                   |
| :----------------------------------------------------------------------- | :---------------------------------------------------------------------------------------- |
| `/ds/registry.json`                                                      | Content-free `@satisium` registry index                                                   |
| `/ds/guard.json`                                                         | Standalone verifier (`scripts/check-design-contract.mjs`) + 5 `.agents/skills/*/SKILL.md` |
| `/ds/system.json`                                                        | Full default 4-socket stack (`preset-neutral`) + verifier + 5 AI skills                   |
| `/ds/color.json`, `/ds/type.json`, `/ds/motion.json`, `/ds/surface.json` | Modular individual sockets + verifier + matching skill(s)                                 |
| `/ds/preset-neutral.json`, `/ds/preset-editorial.json`                   | Styles-only preset packs for non-destructive cartridge swaps                              |

## Workspace Packages

- `packages/core` — Isomorphic pure-TypeScript compilers for Color (OKLCH/WCAG/APCA), Typography (SFNT/WOFF2/fluid clamp + optional Typeset v1.0 prose compiler), Motion v1.7 (analytical ODE springs + built-in `panel` intent + `withReducedBlur`), and Surface v2.0 (lean floor + opt-in superellipse, elevation modes, glass, layers, roles). Zero `node:*` imports in browser builds.
- `packages/checker` — Single-pass zero-dependency tokenizer, rule engines, standalone `check-design-contract.mjs` bundler, and 5 unbranded AI skill templates.
- `packages/cli` — Host loader (`jiti`) and atomic compiler CLI (`build`, `build --check`, `dev`) for authoring custom `*.config.ts` token systems.
- `packages/presets` — Contrasting MIT reference presets (`preset-neutral` and `preset-editorial`).
- `packages/registry` — Static `shadcn` registry serializer, conformance validator, and Cloudflare Pages static hosting artifacts (`_headers`, `_redirects`, `robots.txt`).

## Architecture Specifications

- [docs/01-color-spec.md](./docs/01-color-spec.md) — Color Compiler Specification (v1.6)
- [docs/02-typography-spec.md](./docs/02-typography-spec.md) — UI Typography Compiler (v1.9) & Typeset Compiler (v1.0)
- [docs/03-motion-spec.md](./docs/03-motion-spec.md) — Motion & Choreography Specification (v1.7)
- [docs/04-master-design-system.md](./docs/04-master-design-system.md) — Master Design System Architecture (v2.0)
- [docs/05-platform-architecture.md](./docs/05-platform-architecture.md) — Platform, Registry & Two-Hat Architecture
- [docs/06-execution-roadmap.md](./docs/06-execution-roadmap.md) — Execution Plan & Verification Layers
- [docs/07-surface-spec.md](./docs/07-surface-spec.md) — Surface Compiler Specification (v2.0)

## Local Development & Verification

Requires Node `>=22` and `pnpm@10.12.4`.

```bash
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm registry:build
pnpm registry:validate
pnpm test:smoke
pnpm exec playwright test --project=chromium --project=firefox
pnpm format:check
```

## License

MIT
