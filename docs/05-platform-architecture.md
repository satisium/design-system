
# `satisium/design-system`: Platform, Registry, Studio & Marketplace Architecture Specification

**Document Type:** Platform Engineering, Monorepo, Distribution, Studio & Marketplace Architecture Specification

**Version:** 1.0 (Final Locked Production Platform Specification — Implementing **Color v1.6**, **UI Typography v1.9**, **Motion v1.6**, **Surface v1.3**, and **Master Design System v1.5**)

**Repository:** `satisium/design-system` *(Public, MIT License)*

**Primary Registry Origin:** `https://r.satisium.com` *(Gear 1 Static Cloudflare Pages + Gear 2 Edge Workers)*

**Target Audience:** Platform Architects, Tooling Engineers, Maintainers, AI Coding Agents

**Infrastructure Cost Baseline:** ₹0 / Zero-Credit-Card Launch (Gear 1 Static Direct Upload + Stateless Edge Caching), Scaling Smoothly to Commercial Pro & Creator Marketplace Tiers

---

## 0. Scope, Naming & Architectural Boundaries

### 0.1 Purpose of This Specification

Papers 1–4 lock the **universal web-platform contracts** (Color v1.6, UI Typography v1.9, Motion v1.6, Surface v1.3, Spacing/Layout, and Master v1.5 Governance). This specification (**Paper 5**) locks **how that standard is engineered, packaged, tested, distributed, visually authored in browser Studios, commercialized, and scaled into a multi-creator Marketplace**—without leaking vendor lock-in into any consumer repository.

### 0.2 Naming, Product vs. Org Boundary & Brand-Isolation Contract

* **Repository Name:** `satisium/design-system` — An independent public/commercial product repository alongside `satisium/ui` and `satisium/ease`, housing both the Machine (`packages/{core,checker,presets,registry,cli}`) and the flagship web UI (`apps/web`: Docs/Playground + **System Composer** combining Color, Type, Motion & Surface + **Marketplace Hub**).
* **Product vs. Org Boundary (Detached Consumer Output):** `satisium/design-system` is **not** an internal Satisium org repo storing Satisium's brand tokens. Every consumer—including Satisium Org itself (`Org Base → Group Extensions → Repo Extensions`), the independent Specialist Studios (`color`, `type`, `motion`), and `satisium/design-system`'s own `apps/web`—consumes **detached, self-contained output files** (`*.generated.*`, `surface.css`, `*.contract.json`, `SKILL.md`, `~/scripts/check-design-contract.mjs`) with zero tie back to the `satisium/design-system` repository.
* **Registry Origin:** `https://r.satisium.com` — Dedicated federated registry origin (`https://r.satisium.com/ds/{name}.json` for `@satisium`, `/ui/{name}.json` proxying `https://ui.satisium.com/r/*`, `/s/<hash>.json` for snapshots, `/pro/*` for Wave 2 Pro, `/m/*` for Wave 3 Marketplace).
* **Strict Left-vs-Right Branding Boundary:**
* **Left Side (Tooling & Platform — Branded Satisium):** The `satisium/design-system` repo (`packages/*` + Post-`S6` `apps/web`), `https://r.satisium.com` registry host, `@satisium` / `@satisium-market` / `@satisium-pro` namespaces, optional `npx satisium` CLI, Specialist Studios, and Marketplace Hub.
* **Right Side (Installed Consumer Code — 100% Unbranded & Detached):** Every file written into a developer's repository (`design-system/*.config.ts`, `styles/*`, `~/scripts/check-design-contract.mjs`, `~/.agents/skills/{design-contract,color,typography,motion,ui-port}/SKILL.md`, `preset: "neutral"` / `"editorial"`, and Manifest headers) contains **zero** Satisium branding and **zero** runtime `node_modules` dependencies (registry items never ship `~/AGENTS.md` and never hardcode `~/src/`). Even the `@satisium` entry in `components.json` can be deleted after installation without breaking builds or verification.

### 0.3 Explicit Architectural Non-Goals

* Storing Satisium Org's proprietary brand tokens, product-specific themes, or org governance files inside `satisium/design-system`.
* Storing hundreds of community or commercial presets inside `satisium/design-system` Git history (causes repo bloat, mixes MIT and proprietary licenses, and forces CI redeploys per submission).
* Copy-pasting compiler source code into separate Studio repositories (Specialist Studios and `apps/web` import `@satisium/design-core` directly inside their isolated Hat 2 preview subtree—zero drift).
* Accepting arbitrary executable `.js`, `.ts`, or raw `.css` uploads from third-party Marketplace creators (all preset submissions are strictly schema-validated pure declarative JSON compiled exclusively by trusted `packages/core`).
* Bundling binary `.woff2` font files inside `registry-item.json` payloads.
* Coupling `satisium/design-system` compiler internals or brand tokens into org starter templates (`satisium-core` and private starter/module repos) or into the UI component repo (`satisium/ui`).

---

## 1. Complete End-to-End Platform Architecture

```mermaid
flowchart LR
  %% ==========================================================================
  %% SATISIUM/DESIGN-SYSTEM — COMPLETE HORIZONTAL ARCHITECTURE (v1.0)
  %% ==========================================================================

  subgraph COL1["1. ENGINE & QA — satisium/design-system (Public MIT Repo)"]
    direction TB

    LOADER["<b>Host Config Loader &amp; 4-Pass Merge</b><br/>• Chain: preset → extends → local → scopes<br/>• Pure-JS jiti (npx satisium build) / Studio fetch<br/>• Resolves extendsMode &amp; .woff2 buffers"]

    CORE["<b>Pure-TS Compilers (packages/core)</b><br/>• <b>Color v1.6:</b> 1..N modes, next-themes, OKLCH,<br/>  root-before-subtree, per-cell static safety<br/>• <b>UI Type v1.9:</b> single-base SFNT / hostVar,<br/>  svi/cqi, .typeset quarantine + resume, 7 roles<br/>• <b>Motion v1.6:</b> analytical ODE (locked consts),<br/>  self-contained .motion-* in @layer motion.base<br/>• <b>Surface v1.3:</b> compileSurface thin template"]

    EXT["<b>Pluggable Contracts &amp; Adapters</b><br/>• Standards: shadcn (default), minimal, none, custom<br/>• Adapters: Tailwind v4 (opt-in), future DTCG / M3<br/>• Emits *.contract.json (contractVersion: 1)"]

    GOV_PKG["<b>Governance Generator (packages/checker)</b><br/>• Universal ~/scripts/check-design-contract.mjs<br/>• 5 ~/.agents/skills/*/SKILL.md (0 ~/AGENTS.md)<br/>• Standalone /ds/guard.json shadcn auto-detect"]

    REG_PKG["<b>MIT Reference Presets &amp; Registry Builder</b><br/>• preset-neutral, preset-editorial + /ds/guard.json<br/>• Split-Target registry-item.json (styles/* + ~/)<br/>• CI gate: shadcn registry validate"]

    CLI_PKG["<b>Optional Thin CLI (packages/cli)</b><br/>• build / dev (jiti, S2) • init / add / adopt (S5)<br/>• login / logout → /pro/verify (Wave 2)"]

    QA["<b>Pre-Release Verification Gate (fixtures/)</b><br/>• Vitest: ODE / OKLCH / SFNT / browser purity<br/>• Playwright: Chromium + WebKit + Firefox<br/>• Tokenizer: 0 false positives, &lt;300ms / 300 files"]

    WEB_APP["<b>Flagship Web UI (apps/web — Post-S6)</b><br/>• Docs + Playground + System Composer (4-layer)<br/>• Wave 3 Marketplace Hub UI<br/>• Hat 1: Satisium Org detached CSS shell<br/>• Hat 2: Isolated @satisium/design-core preview"]

    LOADER --> CORE
    EXT --> CORE
    CORE --> REG_PKG
    GOV_PKG --> REG_PKG
    CORE --> CLI_PKG
    GOV_PKG --> CLI_PKG
    REG_PKG --> QA
    CLI_PKG --> QA
    CORE -->|"Hat 2 isolated preview"| WEB_APP
  end

  subgraph COL2["2. SPECIALIST STUDIOS &amp; CATALOG (Separate Product Repos)"]
    direction TB

    STUDIOS["<b>Specialist Authoring Studios</b><br/>• Color • Type / Typeset • Motion (separate repos)<br/>• Hat 1: Satisium Org detached CSS shell<br/>• Hat 2: Isolated @satisium/design-core canvas<br/>• Exports detached files OR compressed URL hash"]

    PRO_CAT["<b>First-Party Pro Catalog (Wave 2 — Private Repo)</b><br/>• Curated commercial 4-layer Full System Packs<br/>• Pure declarative preset.json (isolated from MIT)"]

    MARKET["<b>Wave 3 Marketplace Backend &amp; Hub (in apps/web)</b><br/>• Search, filters, live sandboxes &amp; remixing<br/>• Machine-verified badges (WCAG, modes, 0 KB JS)<br/>• Creator profiles, MoR checkout &amp; licensing"]

    MARKET -.->|"open / fork preset JSON"| STUDIOS
    WEB_APP <-->|"System Composer + Marketplace Hub"| MARKET
  end

  subgraph COL3["3. REGISTRY, STORAGE &amp; DELIVERY (https://r.satisium.com)"]
    direction TB

    GEAR1["<b>Stage 1 (S2): Gear 1 Static Registry (CF Pages — ₹0)</b><br/>• /ds/registry.json (content-free @satisium index)<br/>• /ds/guard.json (10s shadcn AI anti-drift wedge)<br/>• /ds/system.json, /ds/{color,type,motion,surface}.json,<br/>  /ds/preset-neutral.json, /ds/preset-editorial.json"]

    SNAP_W["<b>Stage 2 (Post-S6): Stateless Snapshot Worker (₹0, 0 DB)</b><br/>• /s/&lt;hash&gt;.json (DoS-bounded)<br/>• Decodes URL config → runs packages/core (&lt;5ms)<br/>• Edge-cached immutable registry-item.json"]

    PUB_W["<b>Stage 3/4: Publish Gate &amp; Pro CI (Wave 2–3)</b><br/>• Accepts pure JSON ONLY (0 arbitrary user code)<br/>• Validates contrast, cycles &amp; standard via core<br/>• Pro: KV/D1 at ₹0 → R2; preview: pro-preview.satisium.com"]

    STORAGE[("<b>Private Pro &amp; Marketplace Storage</b><br/>• Wave 2 Pro (₹0, 0 card): Private KV / D1 → R2<br/>• Wave 3 Market: D1 / Postgres + Cloudflare R2<br/>• Zero Pro JSONs in static public/ assets")]

    EDGE_MP["<b>Commercial &amp; Marketplace Edge Routes</b><br/>• /m/{name}.json (@satisium-market — Public)<br/>• /pro/verify &amp; /pro/{name}.json (@satisium-pro — Bearer)"]

    CLI_DIST["<b>CLI Distribution Channels</b><br/>• Primary: npx shadcn@latest add @satisium/*<br/>• Optional: npx satisium init | add | build | adopt | login"]

    PUB_W -->|"index + write JSON"| STORAGE
    STORAGE --> EDGE_MP
  end

  subgraph COL4["4. CONSUMERS &amp; DOGFOOD LOOP (0 Runtime Deps, Detached Output)"]
    direction TB

    C_FILES["<b>Detached, Self-Contained Output Files</b><br/>• Optional authoring: design-system/*.config.ts<br/>  (compiled via npx satisium build / jiti)<br/>• Runtime: globals.css (12-layer), surface.css,<br/>  *.generated.css, motion.generated.ts,<br/>  *.contract.json (v1), opt-in *.tailwind.css<br/>• Governance: ≤20-line Manifests, 5 ~/.agents/skills/*,<br/>  ~/scripts/check-design-contract.mjs"]

    EXT_DEVS["<b>External Devs &amp; shadcn Community</b><br/>• Level 1: /ds/guard.json on existing shadcn repos<br/>• Level 2: Single socket (/ds/{color,type,motion})<br/>• Level 3: /ds/system + styles-only preset-* swaps"]

    SAT_DOGFOOD["<b>Satisium Org Alignment (S3 → S5)</b><br/>• S3–S4: Private org brand hierarchy + core + modules<br/>• S5: public satisium CLI + ui (49/127) → ease"]

    SAT_UPGRADE["<b>Post-S6 Consumer #1 Platforms</b><br/>• apps/web (Docs + Composer + Marketplace Hub)<br/>• Specialist Studios (color, typeset, motion)<br/>• Hat 1 Org detached + Hat 2 isolated preview"]

    C_FILES --> EXT_DEVS
    C_FILES --> SAT_DOGFOOD
    SAT_DOGFOOD -->|"proven contract"| SAT_UPGRADE
  end

  CORE -->|"Hat 2 browser bundle"| STUDIOS
  CORE -->|"sandbox compiler"| MARKET
  CORE -->|"edge bundle"| SNAP_W
  CORE -->|"conformance + compile"| PUB_W

  QA -->|"CI Direct Upload"| GEAR1
  QA -->|"npm npx release"| CLI_DIST

  WEB_APP -->|"composer snapshot hash"| SNAP_W
  STUDIOS -->|"compressed hash"| SNAP_W
  STUDIOS -->|"submit pure preset JSON"| PUB_W
  PRO_CAT -->|"CI publish"| PUB_W
  MARKET <-->|"query / checkout / versions"| STORAGE

  GEAR1 -->|"npx shadcn add"| C_FILES
  SNAP_W -->|"npx shadcn add"| C_FILES
  EDGE_MP -->|"npx shadcn add"| C_FILES
  CLI_DIST -->|"init / adopt / build"| C_FILES
  STUDIOS -.->|"direct copy / download"| C_FILES

  SAT_DOGFOOD -.->|"ergonomic fixes"| LOADER
  SAT_UPGRADE -.->|"brownfield edge cases"| CLI_PKG

  classDef engine fill:#111827,stroke:#60a5fa,stroke-width:1.5px,color:#f8fafc
  classDef qa fill:#172554,stroke:#93c5fd,stroke-width:1.5px,color:#f8fafc
  classDef studio fill:#1e1b2e,stroke:#c084fc,stroke-width:1.5px,color:#f8fafc
  classDef edge fill:#0f241f,stroke:#34d399,stroke-width:1.5px,color:#f8fafc
  classDef storage fill:#0b1f2a,stroke:#38bdf8,stroke-width:1.5px,color:#f8fafc
  classDef consumer fill:#261a12,stroke:#fb923c,stroke-width:1.5px,color:#f8fafc

  class LOADER,CORE,EXT,GOV_PKG,PACKS_PKG,REG_PKG,CLI_PKG engine
  class QA qa
  class WEB_APP,STUDIOS,PRO_CAT,MARKET studio
  class GEAR1,SNAP_W,PUB_W,EDGE_MP,CLI_DIST edge
  class STORAGE storage
  class C_FILES,EXT_DEVS,SAT_DOGFOOD,SAT_UPGRADE consumer

  style COL1 fill:#0b1120,stroke:#3b82f6,stroke-width:2px,color:#93c5fd
  style COL2 fill:#141021,stroke:#a855f7,stroke-width:2px,color:#d8b4fe
  style COL3 fill:#071915,stroke:#10b981,stroke-width:2px,color:#6ee7b7
  style COL4 fill:#1c120c,stroke:#f97316,stroke-width:2px,color:#fdba74

```

---

## 2. Repository Architecture: `satisium/design-system` (Public MIT)

All engine source code (`packages/{core,checker,presets,registry,cli}`), the flagship web UI (`apps/web`), and verification harnesses (`fixtures/`) live inside **one lightweight `pnpm` workspace repository** (`satisium/design-system`) so every compiler, sidecar schema, and checker rule stays version-locked under a single CI pass.

### 2.1 Internal Monorepo Structure

```text
satisium/design-system/
├── .github/workflows/
│   ├── ci.yml                         # Calls satisium/.github ci.yml@v1 + Playwright + shadcn registry validate
│   └── deploy-registry.yml            # Calls satisium/.github deploy-pages.yml@v1 -> Gear 1 (r.satisium.com)
├── docs/                              # Locked 6-Paper Specification Suite
│   ├── 01-color-spec.md               # Color v1.6
│   ├── 02-typography-spec.md          # UI Typography v1.9
│   ├── 03-motion-spec.md              # Motion v1.6
│   ├── 04-master-design-system.md     # Master v1.5
│   ├── 05-platform-architecture.md    # This document (v1.0)
│   └── 06-execution-roadmap.md        # Phased Execution Roadmap
├── packages/
│   ├── core/                          # Browser-isomorphic pure-TS engine (ZERO Node fs/zlib/React imports)
│   │   ├── src/
│   │   │   ├── shared/                # 4-pass deterministic merge, VirtualFileMap types, validation errors
│   │   │   ├── color/
│   │   │   │   ├── compile-color.ts   # compileColor(resolvedChain) -> VirtualFileMap
│   │   │   │   ├── oklch.ts           # OKLCH helpers, WCAG 2.2, APCA (Lc), sRGB/P3 gamut, per-cell contrast solver
│   │   │   │   ├── standards/         # Pluggable validation contracts: index.ts, shadcn.ts, minimal.ts
│   │   │   │   └── adapters/          # Pluggable output emitters: tailwind-v4.ts (+ future dtcg.ts, m3.ts)
│   │   │   ├── type/
│   │   │   │   ├── compile-type.ts    # compileType(resolvedChain, fontBuffers?, decompressWoff2?)
│   │   │   │   ├── sfnt.ts            # Pure-TS SFNT table parser (head, hhea, OS/2) + single-baseline metrics
│   │   │   │   ├── fluid.ts           # Zoom-safe svi/cqi clamp generator + WCAG 1.4.4 audit
│   │   │   │   └── adapters/          # tailwind-v4.ts
│   │   │   ├── motion/
│   │   │   │   ├── compile-motion.ts  # compileMotion(resolvedChain) -> CSS + pure-data TS + sidecar (v1 drops *.generated.d.ts)
│   │   │   │   ├── ode.ts             # Closed-form analytical ODE solver, RDP linear(), least-squares bezier fit
│   │   │   │   └── adapters/          # tailwind-v4.ts, overlays.ts (radix, base-ui, react-aria, popover), waapi.ts
│   │   │   ├── surface/
│   │   │   │   └── generate-surface.ts# compileSurface: thin static template generator (`--radius` anchor only; zero AST/token compiler)
│   │   │   ├── preset/
│   │   │   │   └── validate-preset.ts # Shared conformance validator used by CI, Studios & Publish Gate Worker
│   │   │   └── index.ts               # Public browser-safe exports (also published as @satisium/design-core)
│   ├── checker/                       # Governance generator & universal zero-dependency tokenizer
│   │   └── src/
│   │       ├── lexer.ts               # Fast single-pass TSX/Vue/Svelte/Astro/CSS lexer (skips comments & SVGs)
│   │       ├── rules/                 # color.ts, typography.ts, motion.ts, surface-spacing.ts, shadcn-guard.ts
│   │       ├── build-checker.ts       # Bundles standalone zero-dep `~/scripts/check-design-contract.mjs`
│   │       └── templates/             # 5 collision-free `.agents/skills/{design-contract,color,typography,motion,ui-port}/SKILL.md` (zero `~/AGENTS.md`)
│   ├── presets/                       # 2 MIT Reference Presets (compiled via packages/cli build)
│   │   ├── neutral/                   # Clean neutral default -> `preset-neutral` (styles-only isolation)
│   │   └── editorial/                 # Contrasting warm editorial pack -> `preset-editorial` (styles-only isolation)
│   ├── registry/                      # Static JSON Registry Serializer -> Gear 1 Cloudflare Pages
│   │   ├── src/
│   │   │   ├── serialize.ts           # VirtualFileMap -> Split-Target registry-item.json (`~/` tooling/skills; omitted `~/` for `styles/*`; zero `~/src/` & `~/AGENTS.md`)
│   │   │   └── build-registry.ts      # Emits `dist/ds/{registry,guard,system,color,type,motion,surface,preset-neutral,preset-editorial}.json` + `_headers` + `robots.txt` + `_redirects`
│   │   └── public/_headers            # Cloudflare Pages CORS (*), Content-Type, X-Robots-Tag: noindex on pages.dev & `/`
│   └── cli/                           # Thin Optional CLI (`satisium` — `build`/`dev` in S2; `init`/`add`/`adopt` in S5; `login`/`logout` in Wave 2)
│       └── src/
│           ├── lib/config-loader.ts   # Pure-JS `jiti` TS loader + fractal extends chain + fs .woff2/zlib reader
│           └── commands/              # ds/{build,dev,adopt}.ts + platform/{init,add,login,logout}.ts
├── apps/                              # Flagship Web Surface (Post-S6)
│   └── web/                           # Docs/Playground + System Composer (4-layer) + Wave 3 Marketplace Hub
│       ├── src/styles/                # Hat 1: Satisium Org detached compiled output (Org Base → Group → Repo)
│       └── src/components/preview/    # Hat 2: Isolated @satisium/design-core live preview subtree
└── fixtures/                          # Private QA Harnesses (Never Deployed)
    ├── nextjs-tw4/                    # Next.js App Router + Tailwind v4 + next-themes + motion/react + .typeset
    ├── plain-html/                    # Zero-framework pure W3C CSS fixture
    ├── corpus-noisy/                  # 300-file tokenizer benchmark + SVGs + emails/ + opengraph-image.tsx
    └── playwright/                    # 3-browser computed-style test suite (Chromium, WebKit, Firefox)

```

### 2.2 Internal Package Dependency Graph

```mermaid
flowchart LR
  CORE["packages/core<br/>(Pure TS, 0 Node/React deps)"]
  CHECKER["packages/checker<br/>(Zero-dep lexer + SKILL templates)"]
  PRESETS["packages/presets<br/>(2–3 Pure JSON MIT Packs)"]
  REGISTRY["packages/registry<br/>(Static JSON Builder → https://r.satisium.com)"]
  CLI["packages/cli<br/>(Host Loader + init/build/dev/adopt)"]
  WEB["apps/web<br/>(Docs/Playground + System Composer + Marketplace Hub)<br/>Hat 1: Org detached CSS | Hat 2: Isolated CORE"]
  FIXTURES["fixtures/<br/>(Vitest + 3-Browser Playwright + 300-File Bench)"]

  CORE --> PRESETS
  CORE --> REGISTRY
  CHECKER --> REGISTRY
  PRESETS --> REGISTRY
  CORE --> CLI
  CHECKER --> CLI
  PRESETS --> CLI
  CORE -.->|"Hat 2 isolated preview only"| WEB
  REGISTRY --> FIXTURES
  CLI --> FIXTURES

  classDef pkg fill:#111827,stroke:#60a5fa,stroke-width:1.5px,color:#f8fafc
  classDef app fill:#1e1b2e,stroke:#c084fc,stroke-width:1.5px,color:#f8fafc
  classDef qa fill:#172554,stroke:#93c5fd,stroke-width:1.5px,color:#f8fafc
  class CORE,CHECKER,PRESETS,REGISTRY,CLI pkg
  class WEB app
  class FIXTURES qa

```

### 2.3 Hard Package Boundaries & Browser-Purity Invariant

1. **`packages/core` Is Strictly Pure & Synchronous:** Zero imports from `node:fs`, `node:path`, `node:zlib`, `process`, React, or any DOM global. CI enforces this with an automated browser-target bundle check (`esbuild --platform=browser --bundle`) that must pass with zero polyfills and zero warnings.
2. **Host Loader Isolation (`packages/cli/src/lib/config-loader.ts`):** All filesystem operations—reading `design-system/*.config.ts` via bundled pure-JS **`jiti`** (working identically on Node `22+` across CommonJS and ESM repos with zero consumer `tsx`/`ts-node` dependencies), walking relative `extends` paths, loading `.woff2` buffers into `Uint8Array`, and passing `zlib.brotliDecompressSync`—stay strictly inside the CLI Host Loader (for Node) or the Studio's client shell (for browser WASM Brotli). Both pass identical plain object chains into `packages/core`.
3. **Sidecar Contract Protocol (`*.contract.json`):** Every socket compiler emits a compact JSON sidecar embedding `"contractVersion": 1` alongside `"socket"` and `"specVersion"`. `packages/checker` builds **one identical universal `~/scripts/check-design-contract.mjs`** bundled into non-preset registry items (`/ds/{guard,system,color,type,motion,surface}.json`). At runtime, `check-design-contract.mjs` auto-discovers `*.contract.json` in **both** `styles/{color,type,motion}/` and `src/styles/{color,type,motion}/` via `JSON.parse()` (`<2ms`), validates `"contractVersion": 1` (exiting `2` with `npx shadcn@latest add @satisium/guard` on mismatch), and gates Surface bracket checks strictly on `styles/surface.css` or `src/styles/surface.css` presence on disk.

---

## 3. Distribution & CLI Architecture: Native `shadcn` CLI vs. Optional `npx satisium` CLI

The platform adopts a **native-first distribution strategy** (aligned with `cli-strategy.md` v1.1): `shadcn` CLI is the primary distribution channel for React/Tailwind developers, while a thin optional `npx satisium` CLI handles strictly the five jobs `shadcn` CLI cannot do.

### 3.1 Exact Responsibility Matrix

| Workflow | Primary: `npx shadcn@latest add` | Optional: `npx satisium` CLI |
| --- | --- | --- |
| **Level 1: Drop-In AI Anti-Drift on Existing `shadcn` Repos** | `npx shadcn@latest add @satisium/guard` (or `https://r.satisium.com/ds/guard.json`) — installs universal `~/scripts/check-design-contract.mjs` (`shadcn` auto-detect) + 5 `~/.agents/skills/*/SKILL.md` in 10 seconds (never ships `~/AGENTS.md`). | Not required. |
| **Level 2 & 3: Single Socket, Full System & Preset Hot-Swaps** | `npx shadcn@latest add @satisium/color` / `system` / `preset-editorial` (`https://r.satisium.com/ds/{name}.json`) — flat names, styles-only preset swap isolation, `--dry-run`, `--diff`, `view`, and MCP discovery natively. | Available as `npx satisium add` for non-`shadcn` / framework-agnostic `registry:file` installs (refuses React UI blocks and prints `npx shadcn@latest add ...`). |
| **Non-`shadcn` Stacks & Host File Wiring** | Requires `components.json` for alias rewriting; prints paste instructions in `docs`. | **`npx satisium init [preset]`** composes `/ds/guard.json` + `/ds/preset-<name>.json`, works with zero `components.json` (omitting `*.tailwind.css` when Tailwind is absent), wires `globals.css` line-1 `@layer`, `package.json` scripts, and sentinel-bounded `AGENTS.md` pointer. |
| **Local Config Compilation (`design-system/*.config.ts`)** | Not applicable (static delivery only). | **`npx satisium build` / `dev`** (pure-JS `jiti` loader + atomic write-temp-then-rename; `build --check` exits `2` on drift). |
| **Porting External Components (`shadcn`, Base UI, Magic UI, Origin UI)** | No automated token/motion rewrite. | **`npx satisium adopt <path>`** runs a deterministic codemod rewriting raw grays, heading utilities, `transition-all`, and Radix `animate-in`, paired with `~/.agents/skills/ui-port/SKILL.md`. |
| **Wave 2 Pro License Onboarding** | Sends `Authorization: Bearer ${SATISIUM_LICENSE_KEY}` from `.env.local` via `components.json`. | **`npx satisium login` / `logout`** verifies key live against `GET https://r.satisium.com/pro/verify`, writes `SATISIUM_LICENSE_KEY` strictly to gitignored `.env.local`, and registers `@satisium-pro` in `components.json`. |

### 3.2 Dual Zero-Runtime-Dependency Consumer Modes

* **Static-Only Consumer Mode (Default for Registry & Studio Users):** Installs strictly compiled artifacts (`styles/*` without `~/`, `~/scripts/check-design-contract.mjs`, `~/.agents/skills/*/SKILL.md`). Zero config files, zero local compiler, zero npm dependencies. Users tweak visually in a Studio or System Composer and re-run `npx shadcn@latest add https://r.satisium.com/s/<hash>.json`.
* **Local Authoring Mode (Code-First Teams):** Adds `design-system/*.config.ts` (typed optionally via `@satisium/design-core` in `devDependencies` or plain `satisfies` / JSDoc) compiled via one-shot `npx satisium build` / `dev` (using pure-JS `jiti`). Neither mode ever adds a runtime design-system dependency to `package.json`.

### 3.3 Registry Schema & Split-Target Hygiene Rules (`registry-strategy.md` v1.1)

1. **Content-Free Root Index (`/ds/registry.json`):** Follows the official `shadcn` registry index schema so consumers and MCP agents discover `@satisium/*` items cleanly; `items[].files[]` MUST NOT include `content`.
2. **Flat Item Names (`/ds/{name}.json`):** Every item `name` matches `/^[a-z0-9]+(?:-[a-z0-9]+)*$/` (zero `/` slashes—e.g. `preset-neutral`, `preset-editorial`).
3. **Split-Target Convention & Non-Destructive Law:**
   * **Root Tooling & AI Skills:** Explicit `~/` prefix (`~/scripts/check-design-contract.mjs`, `~/.agents/skills/{design-contract,color,typography,motion,ui-port}/SKILL.md`). NEVER ship `~/AGENTS.md`.
   * **Compiled Styles & Sidecars:** Omit `~/` prefix (`styles/color/color.generated.css`, `styles/surface.css`) so `shadcn` resolves relative to the project's source root (`src/styles/...` or `styles/...`). NEVER hardcode `~/src/`.
   * **Styles-Only Preset Swap Isolation:** `preset-neutral` and `preset-editorial` ship strictly replaceable `styles/*` files (zero `*.config.ts`, zero scripts, zero skills).
   * **Zero `@satisium/*` Runtime Dependencies:** Every item sets `"dependencies": []` (never locking consumers into `@satisium/*`), and every `*.contract.json` embeds `"contractVersion": 1`.
4. **CI Validation & Stage 1 Static Hygiene:** Every build of `packages/registry` runs `shadcn registry validate` and emits `dist/_headers` (`Access-Control-Allow-Origin: *`, `Content-Type: application/json; charset=utf-8`, `X-Robots-Tag: noindex` on `pages.dev` & `/`), `dist/robots.txt`, and `dist/_redirects`.
5. **No Binary `.woff2` Inlining:** Static JSON carries strictly UTF-8 text. Public registry typography items ship with `hostVar` (`next/font/google`) or clean system/external stacks, never base64-bloated font binaries.

---

## 4. The 4-Stage Registry, Storage & Edge Delivery Architecture (`https://r.satisium.com`)

Splitting `https://r.satisium.com` into four infrastructure stages matched to request physics keeps free public distribution and initial commercial Pro launch at **₹0 / zero credit card** while scaling cleanly into a high-volume Creator Marketplace.

| Stage / Tier | Route Pattern | Infrastructure & Storage | Compile Timing & Cache Strategy | Cost & Org State / Wave |
| --- | --- | --- | --- | --- |
| **Stage 1: Public Static DS Registry** | `/ds/registry.json`, `/ds/guard.json`, `/ds/system.json`, `/ds/color.json`, `/ds/type.json`, `/ds/motion.json`, `/ds/surface.json`, `/ds/preset-neutral.json`, `/ds/preset-editorial.json` | **Gear 1 Cloudflare Pages** (Direct Upload from `satisium/design-system` CI; direct `r.satisium.com` in `S2`, moving upstream to `r-ds-origin.pages.dev` when Stage 2 Worker launches). | Pre-compiled in CI; pure static CDN files (`public, max-age=300, s-maxage=300, stale-while-revalidate=86400`). | **₹0** (`0/500` build quota, unlimited static bandwidth) — **State `S2`**. |
| **Stage 2: Federated Gateway + Snapshots** | `/ds/*`, `/ui/*`, `/s/<hash>.json` | **Gear 2 Thin Cloudflare Worker** (`r-gateway`) proxying `r-ds-origin.pages.dev` + `ui.satisium.com/r/*` + stateless `/s/<hash>.json` (DoS-bounded: `8 KB` URL / `64 KB` decompressed, Zero DB). | `/s/<hash>.json` decodes URL config, runs `packages/core` in `<5ms` CPU, caches with `public, max-age=31536000, immutable`. | **₹0** (Workers Free 100k req/day) — **Post-`S6` (Phase 6A)**. |
| **Stage 3: First-Party Pro Auth** | `/pro/registry.json` *(public metadata)*, `/pro/verify` *(Bearer)*, `/pro/{name}.json` *(Bearer)* | **Zero-Card Launch Storage:** Private commercial Pro CI uploads validated Pro JSONs to **Private Cloudflare KV / D1** (migrating to **Private R2** post-revenue); **strictly zero Pro JSONs in static `public/` assets**; minified previews on `pro-preview.satisium.com` (`productionBrowserSourceMaps: false`). | Auth-first Bearer validation (`401`/`403` before `404`), `Cache-Control: private, no-store`, `Vary: Authorization`. | **₹0** (KV/D1 Workers Free, 0 credit card) → **$5/mo + R2** post-revenue — **Wave 2 Storefront (Phase 6B)**. |
| **Stage 4: Open Creator Marketplace** | `/m/{name}.json` *(Public)* & `/m/pro/{name}.json` *(Paid)* | **Cloudflare D1** (catalog metadata, search, creator profiles, versions, licenses) + **Private Cloudflare R2** (immutable compiled `slug@semver.json`) + **Publish Gate Worker**. | Compiled **once** on publish via `packages/core`; downloads serve pre-compiled immutable JSON straight from edge-cached R2. | Scales with Marketplace GMV — **Wave 3 Marketplace (Phase 6C)**. |

### 4.1 Request Routing & Publish Gate Flow (`r.satisium.com`)

```mermaid
flowchart LR
  subgraph CLIENTS["Clients &amp; Agents"]
    SHAD["npx shadcn@latest add<br/>(CLI &amp; MCP Server)"]
    STUDIO_C["Browser Authoring Studios<br/>(Color • Type • Motion • Mixer)"]
    PRO_CI["Private Pro Repo CI"]
  end

  subgraph ROUTER["r.satisium.com Edge Router"]
    R1["/ds/* (r-ds-origin)<br/>&amp; /ui/* (ui.satisium.com/r/*)"]
    R2["/s/&lt;hash&gt;.json<br/>Stateless Hash Worker"]
    R3["POST /publish<br/>Publish Gate Worker"]
    R4["/m/*, /pro/verify &amp; /pro/*<br/>Catalog &amp; Auth Worker"]
  end

  subgraph DATA["Edge Caches &amp; Persistence"]
    CDN["Cloudflare Edge Cache<br/>(Immutable Hit = 0 Worker CPU)"]
    CORE_E["Bundled packages/core<br/>(Validate + Compile Pure JSON)"]
    R2_B[("Private KV / D1 (Wave 2 ₹0)<br/>→ Private R2 (Post-Rev / Wave 3)<br/>(0 Pro JSONs in public/)")]
    D1_DB[("D1 / Postgres<br/>Metadata, Search, Versions,<br/>Bearer Licenses")]
  end

  SHAD -->|"public sockets &amp; presets"| R1
  SHAD -->|"Studio snapshot URL"| R2
  SHAD -->|"Marketplace / Pro Bearer"| R4

  STUDIO_C -->|"1-click share hash"| R2
  STUDIO_C -->|"submit pure preset.json"| R3
  PRO_CI -->|"CI upload (no public/)"| R2_B

  R2 <--> CDN
  R2 -->|"cache miss (&lt;5ms)"| CORE_E
  R3 -->|"1. conformance gate"| CORE_E
  CORE_E -->|"2. write immutable v1.json"| R2_B
  R3 -->|"3. index &amp; badge"| D1_DB

  R4 -->|"verify Bearer (/pro/verify &amp; /pro/*)"| D1_DB
  R4 -->|"stream from private KV/D1/R2"| R2_B
  R4 <--> CDN

  classDef client fill:#261a12,stroke:#fb923c,stroke-width:1.5px,color:#f8fafc
  classDef route fill:#0f241f,stroke:#34d399,stroke-width:1.5px,color:#f8fafc
  classDef data fill:#0b1f2a,stroke:#38bdf8,stroke-width:1.5px,color:#f8fafc

  class SHAD,STUDIO_C,PRO_CI client
  class R1,R2,R3,R4 route
  class CDN,CORE_E,R2_B,D1_DB data

```

### 4.2 Consumer Multi-Namespace Registration (`components.json`)

Developers configure only the namespaces they use—keeping public MIT installs completely keyless while enabling native Bearer authentication for licensed packs:

```json
{
  "registries": {
    "@satisium": "https://r.satisium.com/ds/{name}.json",
    "@satisium-ui": "https://r.satisium.com/ui/{name}.json",
    "@satisium-market": "https://r.satisium.com/m/{name}.json",
    "@satisium-pro": {
      "url": "https://r.satisium.com/pro/{name}.json",
      "headers": {
        "Authorization": "Bearer ${SATISIUM_LICENSE_KEY}"
      }
    }
  }
}
```

---

## 5. Browser Authoring Studios & Complex Marketplace Architecture

### 5.1 Studio Compilation Contract, Post-`S6` `apps/web` & the Two-Hat Isolation Rule

Once the `S2`–`S6` org alignment sequence completes, `satisium/design-system` expands into `apps/web` (the flagship web UI combining Docs/Playground + **System Composer** across Color, Type, Motion & Surface + **Marketplace Hub**), while the independent **Specialist Studios** (`color`, `type`/`typeset`, `motion`) launch in their own lightweight product repositories. Both `apps/web` and the Specialist Studios import `@satisium/design-core` directly (never copy-pasting compiler code) and strictly enforce the **Two-Hat Isolation Rule**:

* **Hat 1 (App Shell):** The navigation, sidebars, chrome, and page frame of `apps/web` and each Specialist Studio are styled exclusively by **Satisium Org's detached compiled output** (private org brand hierarchy: `Org Base → Group Extensions → Repo Extensions`, installed as self-contained `styles/*` files), with zero coupling back to `packages/core`.
* **Hat 2 (Interactive Preview Canvas):** The live playground, System Composer canvas, and Studio preview subtrees import `@satisium/design-core` inside an isolated subtree (`data-color-scope`, `data-type-scope`, `data-motion-scope` / scoped stylesheet or sandboxed frame) to invoke `compileColor()` / `compileType()` / `compileMotion()` synchronously at 120fps and render user or Marketplace configs live—without ever bleeding into the host app shell.
* **Three Universal Export Paths:**
1. **Direct Copy / ZIP Download:** Writes exact unbranded `*.config.ts` + `*.generated.*` + `*.contract.json` files locally.
2. **One-Click CLI Snapshot:** Compresses the pure JSON config into a URL-safe hash pointing to `https://r.satisium.com/s/<hash>.json` (0 DB rows).
3. **Marketplace Publish / Remix:** Submits pure declarative `preset.json` to the Publish Gate Worker with remix attribution metadata.



### 5.2 Atomic Composition Data Model

Inside the Marketplace database (D1/Postgres), a **Full System Pack** is never stored as a giant monolithic blob—it is a lightweight composition manifest referencing four atomic socket presets:

```json
{
  "slug": "atelier-warm",
  "version": "1.2.0",
  "type": "full-system-pack",
  "sockets": {
    "color": "color-obsidian-warm@1.1.0",
    "type": "type-editorial-serif@1.0.0",
    "motion": "motion-apple-fluid@1.0.0",
    "surface": "surface-soft-8px@1.0.0"
  },
  "badges": ["shadcn-ready", "4-modes", "wcag-aaa", "reduced-motion-safe", "0kb-js"]
}

```

This single model natively supports browsing and installing standalone Color themes, standalone Motion packs, and complete 4-layer Full System Packs—while letting any user open a pack in the Studio, swap Creator A's Color socket with Creator B's Typography socket, and install or publish the remix immediately.

### 5.3 Five Non-Negotiable Marketplace Guardrails

1. **Strict Pure-Data Submissions (Zero Arbitrary User Code):** Creators submit strictly schema-validated declarative JSON (`color.preset.json`, `type.preset.json`, `motion.preset.json`, `surface.preset.json`). Only trusted `packages/core` running inside the Publish Gate Worker emits CSS, TS, and JSON artifacts—eliminating supply-chain XSS, CSS injection, and malicious script execution across every user install.
2. **Automated Conformance Gate & Machine-Verified Badges:** The Publish Gate Worker rejects any submission with cyclic aliases, invalid `oklch()` syntax, missing `standard` floor tokens, WCAG 1.4.4 violations, or non-compositor motion rules. Marketplace badges (`shadcn-ready`, `4 Modes`, `WCAG AA/AAA`, `0 KB JS`, `Reduced-Motion Safe`) are computed automatically by `packages/core` rather than self-reported.
3. **Immutable Versioned Artifacts (`slug@1.0.0`, `slug@1.1.0`):** Compiled JSON files written to R2 are immutable. Creator updates publish a new semver artifact and advance a `latest` pointer—protecting teams who pin versions in CI or client handoffs from silent visual regressions.
4. **Non-Destructive Hot-Swaps Across Presets:** Because every Marketplace pack conforms to the shared semantic floor (`standard: "shadcn"` default for Marketplace listings) and emits decoupled CSS/TS contracts, users hot-swap between any two packs with **zero edits to component JSX**.
5. **Font Licensing Boundary:** Marketplace typography packs may reference Google Fonts (`hostVar` / `registry:font`), open-source OFL fonts, or declare commercial foundry fonts strictly as `"Bring Your Own License"` slots with pre-calibrated fallback metrics—never hosting or redistributing proprietary `.woff2` binaries illegally.

---

## 6. `@satisium` Ecosystem Integration & Open-Core Infrastructure Model

### 6.1 Organization Repository & Domain Topology

| `@satisium` Repository | Visibility / License | Primary Domain / Output | Architectural Role & Touch Policy |
| --- | --- | --- | --- |
| **`satisium/design-system`** | Public (MIT) | `https://r.satisium.com/ds/*` + `@satisium/design-core` + optional `satisium` CLI + Post-`S6` `apps/web` | Independent public/commercial product (`packages/{core,checker,presets,registry,cli}` + `fixtures/` in `S2`; `apps/web` Post-`S6`). **Active build target (`S2` / `S5`).** |
| **Org Governance & Brand Authoring** | Private | Org Governance + 3-Tier Brand Hierarchy (`Org Base → Group → Repo`) | Governs org-wide registry/domain bindings (`https://r.satisium.com`) and compiles Satisium Org's own detached outputs (`S3`) for org apps. |
| **`.github`** | Public | Shared CI/CD (`ci.yml@v1`, `deploy-pages.yml@v1`) | Reused directly by `satisium/design-system` for CI and Gear 1 Cloudflare Pages Direct Upload. |
| **`ui`** | Public (MIT + Pro) | `https://ui.satisium.com/r/*` (federated at `/ui/*`) | Animated React/Next.js UI components (49 primitives / 127 registry items). Unchanged during `S2`; **Live Upgrade Target #1 in `S5`** (hardens `npx satisium adopt`). |
| **`ease`** | Public (MIT) | `https://ease.satisium.com` | Standalone Cubic-Bézier & Spring ODE curve tool (holds zero motion token architecture). **Live Upgrade Target #2 in `S5`** after `ui`. |
| **`satisium-core`** & **Private Module Vault** | Public / Private | App Factory & Starter Templates | Aligns onto the private org brand hierarchy's detached outputs in **`S3` (`satisium-core`)** and **`S4` (private module vault)**, keeping templates decoupled from `packages/core`. |
| **`satisium-assets`** | Public (Mixed: `brand/` ARR, demo media MIT) | `https://assets.satisium.com` | Single-origin static media & demo OFL font CDN. |
| **Specialist Studios & Private Pro Catalog** *(Post-`S6`)* | Public / Private Product | `color.satisium.com`, `typeset.satisium.com`, `motion.satisium.com`, `pro-preview.satisium.com`, `https://r.satisium.com/pro/*` | Independent Specialist Studio repos wearing Hat 1 (Org detached CSS) + Hat 2 (`@satisium/design-core` isolated canvas), plus private commercial Pro catalog (Private KV/D1 → R2; minified-only `pro-preview.satisium.com` iframe previews; strictly zero Pro JSONs in `public/`). |

### 6.2 Consumer #1 Boundary, Execution Sequence & 3-Wave Open-Core Sustainability

* **Detached Consumer #1 & Org Sequencing Boundary:** Satisium's own repositories follow the strict org execution ledger: **`S2`** builds the headless engine + Stage 1 `/ds/*` static registry (`r.satisium.com`); **`S3`** authors the private 3-tier org brand hierarchy and aligns `satisium-core`; **`S4`** aligns the private opt-in module vault; **`S5`** publishes public `satisium` CLI and converges `ui` then `ease`; **`S6`** verifies the Org End State; and **Post-`S6`** launches `apps/web`, Specialist Studios, Stage 2 Gateway Worker, and Wave 2 Pro. Every Satisium app consumes strictly detached compiled outputs (`styles/*`), while `apps/web` and the Specialist Studios isolate `@satisium/design-core` strictly inside their Hat 2 interactive preview canvas.
* **3-Wave Monetization Alignment:**
1. **Wave 1 (MIT Wedges → `UI Pro` LTD):** Public `satisium/design-system`, `/ds/guard.json` AI anti-drift wedge for `shadcn` devs, `ease`, and free `ui` primitives drive organic developer trust and convert into `UI Pro` one-time Lifetime Deals via a zero-upfront Merchant of Record.
2. **Wave 2 (First-Party Pro Storefront — ₹0 / Zero-Card Storage):** Curated private Full System Packs and UI Pro blocks hosted at ₹0 / zero credit card on **Private Cloudflare KV / D1** (migrating to Private R2 post-revenue; strictly zero Pro JSONs in static `public/` assets), served over `https://r.satisium.com/pro/{name}.json` + `/pro/verify` (for `npx satisium login`), with live minified-only iframe previews on **`pro-preview.satisium.com`**.
3. **Wave 3 (Open Creator Marketplace & Collaborative SaaS):** D1 + Private R2 + Publish Gate Worker powering third-party creators, remixing, and recurring cloud workspace tiers via the **Marketplace Hub inside `apps/web`**.


* **Zero Ad Networks & ₹0 Infrastructure Discipline:** Programmatic display/third-party ad networks are permanently excluded. Gear 1 Cloudflare Pages Direct Upload (`0/500` build quota, unlimited static bandwidth) handles all public static registries and client-side Studios; Gear 2 Workers activate strictly for stateless `/s/*` edge caching and authenticated commercial endpoints.

---

## 7. Locked Platform Invariants

| Dimension | v1.0 Platform Guarantee |
| --- | --- |
| **Repository & Package Boundary** | Single Public MIT workspace `satisium/design-system` (`packages/{core,checker,presets,registry,cli}` + `fixtures/` + `docs/` in `S2`; `apps/web` Post-`S6`). `packages/core` passes strict browser-target bundle checks with zero Node/React polyfills. |
| **Product vs. Org & Two-Hat Isolation** | `satisium/design-system` is an independent product (not an org token store). All Satisium consumers—including Post-`S6` `apps/web` and Specialist Studios—use Satisium Org's detached outputs for Hat 1 (App Shell) and isolate `@satisium/design-core` strictly inside Hat 2 (Interactive Preview Canvas). |
| **Zero-Lock-In Consumer Output** | 100% unbranded, detached Split-Target consumer files (`styles/*` without `~/`, `~/scripts/check-design-contract.mjs`, 5 `~/.agents/skills/*/SKILL.md`, `*.contract.json` with `"contractVersion": 1`; zero `~/src/`, zero `~/AGENTS.md`, v1 drops `*.generated.d.ts`), 0 runtime npm dependencies, dual Static-Only and `jiti`-based `npx satisium build` Local Authoring modes. |
| **Native `shadcn` + Thin Optional CLI** | `npx shadcn@latest add` is the primary install path (including 10-second `/ds/guard.json` anti-drift wedge); optional `npx satisium` CLI adds strictly `init`, non-`shadcn` `add`, `jiti` `build`/`dev`, `adopt` codemod, and Wave 2 `login`/`logout` (`/pro/verify`). |
| **4-Stage `https://r.satisium.com` Registry** | Stage 1 Gear 1 Static CF Pages `/ds/*` (`S2`, ₹0, content-free `/ds/registry.json`, styles-only `preset-*` swaps) → Stage 2 Gateway + `/s/<hash>.json` Worker (₹0, 0 DB) → Stage 3 Wave 2 Pro on Private KV/D1 at ₹0 / zero card (migrating to Private R2 post-revenue; zero `public/` Pro leaks; `pro-preview.satisium.com` minified iframes; `/pro/verify` + Bearer `/pro/*`) → Stage 4 D1 + R2 + Publish Gate `/m/*`. |
| **Studio & Marketplace Safety** | Studios and `apps/web` import `@satisium/design-core` directly in Hat 2 (zero copy drift); Marketplace accepts **pure declarative JSON only** (zero arbitrary user code), validates and grades via `packages/core`, stores immutable semver artifacts in R2, composes Full Packs from 4 atomic sockets, and enforces clean font-licensing boundaries. |

---

