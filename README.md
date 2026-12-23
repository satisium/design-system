# Satisium Design System

**Pure W3C CSS compilers, standalone `<300ms` anti-drift verifier, local TypeScript config CLI, MIT reference presets, and static `shadcn` registry (`https://r.satisium.com/ds/*`).**

[![Registry](https://img.shields.io/badge/r.satisium.com-live-090809?style=flat-square)](https://r.satisium.com/ds/registry.json)
[![License](https://img.shields.io/github/license/satisium/design-system?style=flat-square&color=090809)](LICENSE)
[![Stars](https://img.shields.io/github/stars/satisium/design-system?style=flat-square&color=090809)](https://github.com/satisium/design-system/stargazers)
[![Sponsors](https://img.shields.io/badge/sponsor-satishkumarsajjan-090809?style=flat-square)](https://github.com/sponsors/satishkumarsajjan)

Built around **Fixed Sockets, Swappable Cartridges**: consumer applications receive plain CSS, machine-readable `*.contract.json` sidecars, a zero-dependency contract verifier, and collision-free AI skills — with **zero `@satisium/*` runtime dependencies**.

```text
  4 Sockets                       Parity & Verification
  ┌──────────────────────────┐    ┌────────────────────────────────┐
  │ color   (OKLCH/WCAG/APCA)│───▶│ *.generated.css                │
  │ type    (fluid/typeset)  │───▶│ *.contract.json                │
  │ motion  (ODE springs)    │───▶│ check-design-contract.mjs      │
  │ surface (modes/glass)    │───▶│ .agents/skills/*/SKILL.md      │
  └──────────────────────────┘    └────────────────────────────────┘
```

## Quickstart (`shadcn` Static Registry)

Install the full 4-socket system (`surface`, `color`, `type`, `motion`) plus the verifier and 5 AI skills into any Next.js / Tailwind v4 project:

```bash
npx shadcn@latest add https://r.satisium.com/ds/system.json
```

Verify design-contract compliance across your repository in `<300ms`:

```bash
node scripts/check-design-contract.mjs
```

Hot-swap a curated preset cartridge with zero JSX edits:

```bash
npx shadcn@latest add https://r.satisium.com/ds/preset-editorial.json --overwrite
```

## Live Registry Endpoints (`https://r.satisium.com/ds/*`)

| Endpoint | Purpose |
| :--- | :--- |
| `/ds/registry.json` | Content-free `@satisium` registry index |
| `/ds/guard.json` | Standalone verifier (`scripts/check-design-contract.mjs`) + 5 `.agents/skills/*/SKILL.md` |
| `/ds/system.json` | Full default 4-socket stack (`preset-neutral`) + verifier + 5 AI skills |
| `/ds/color.json`, `/ds/type.json`, `/ds/motion.json`, `/ds/surface.json` | Modular individual sockets + verifier + matching skill(s) |
| `/ds/preset-neutral.json`, `/ds/preset-editorial.json` | Styles-only preset packs for non-destructive cartridge swaps |

## Workspace Packages

- `packages/core` — Isomorphic pure-TypeScript compilers for Color, Typography, Motion v1.7, and Surface v2.0.
- `packages/checker` — Single-pass zero-dependency tokenizer, rule engines, standalone verifier bundler, and 5 unbranded AI skill templates.
- `packages/cli` — Host loader (`jiti`) and atomic compiler CLI (`build`, `build --check`, `dev`).
- `packages/presets` — Contrasting MIT reference presets (`preset-neutral` and `preset-editorial`).
- `packages/registry` — Static `shadcn` registry serializer, conformance validator, and Cloudflare Pages static hosting artifacts.

## Local Development & Verification

Requires Node `>=22` and `pnpm@10.12.4`.

```bash
pnpm install --frozen-lockfile
pnpm lint && pnpm typecheck && pnpm test && pnpm build
pnpm registry:build && pnpm registry:validate
```

---

Part of **[The Satisium Umbrella](https://satisium.com)** · [Discord](https://discord.gg/Jp3mJnqMT) · [X](https://x.com/satisium) · [Threads](https://www.threads.com/@satisium) · [Instagram](https://www.instagram.com/satisium/) · [Email](mailto:hello@satisium.com) · [Sponsors](https://github.com/sponsors/satishkumarsajjan)
