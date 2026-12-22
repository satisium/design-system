# Surface Compiler Specification (v2.0)

**Version:** 2.0 (Lean Floor + Opt-In Modules — Pure W3C CSS Core + Optional Tailwind v4 Adapter + `surface.contract.json` Sidecar + `surface/*` Checker Rules)

**Layer:** `@layer surface` (placed after `base` and before `color.base`)

**Runtime Footprint:** 0 KB JavaScript (100% Pure W3C CSS)

---

## 1. Philosophy: Lean Floor, Zero-Byte Opt-In

`compileSurfaceV2()` replaces static `surface.css` v1.3 when a project declares any Surface v2.0 property. Minimal `{ radius: "0.5rem" }` configs remain 100% compatible and continue emitting flat `surface.css` v1.3 via the deprecated `compileSurface()` helper until opted in.

When a module is omitted from `surface.config.ts`, **zero bytes** are emitted for it.

## 2. Config Schema (`design-system/surface.config.ts`)

| Field | Default | Purpose |
| :--- | :--- | :--- |
| `radius` | `"0.5rem"` | Single anchor (`--radius`) driving derived steps. |
| `radiusSteps` | `sm (-4px), md (-2px), lg (0px), xl (+4px), 2xl (+8px), 3xl (+14px)` | Derived `--surface-radius-*` steps via `calc()`. |
| `cornerShape` | `null` | Opt-in CSS `corner-shape` allowlist: `"round" \| "squircle" \| "scoop" \| "bevel" \| "notch"` or `superellipse(<number>)`, emitted inside `@supports` as a progressive enhancement (Chromium-only). |
| `elevation.mode` | `"box"` | `"box" \| "drop" \| "none"`. |
| `elevation.darkMode` | `"specular"` (box) / `"none"` (drop/none) | Dark mode treatment for shadows/filters. `mode: "drop"` + `darkMode: "specular"` throws a compile-time error. |
| `elevation.zeroDefaultShadows` | `mode !== "box"` | Zeroes Tailwind default `--shadow-*` utilities to prevent dead/accidental shadows. |
| `elevation.scale` | `DEFAULT_DROP_SCALE` | Light/dark alphas and offsets for `drop` mode (`--surface-drop-*` / `.surface-drop-*`). |
| `elevation.custom` | `null` | Named optical shadow pairs (`{ light, dark }`) → `--surface-shadow-<name>`. |
| `borders.default` | `"hairline"` | `"hairline" \| "none"`. When `"none"`, raw border classes trigger `surface/border-policy`. |
| `borders.severity` | `"warning"` | `"warning" \| "error"` for `surface/border-policy`. |
| `borders.width` | `"1px"` | Base border width recorded in contract sidecar. |
| `glass.blur` | `null` | Named backdrop blur tokens → `--surface-blur-*` & `.surface-glass-*`. |
| `glass.edgeFade` | `null` | Progressive top/bottom/left/right masked edge blurs. |
| `layers` | `null` | Integer z-index layer scale → `--surface-z-*` & `.surface-z-*`. |
| `scrollbar` | `false` | Opt-in thin semantic scrollbar chrome (`true` for defaults, or `{ width, radius, track }`). Disabled by default so global `*` scrollbar resets are never emitted unrequested. |
| `roles` | `null` | Composite `[data-surface-role="<name>"]` presets combining `radius`, `elevation`, and `blur`. |
| `adapters.tailwindV4` | `true` | Emits cycle-free `styles/surface/surface.tailwind.css`. |
| `scopes` | `{}` | Path-based scope metadata recorded in `surface.contract.json`. |
| `ignorePaths` | `DEFAULT_SURFACE_V2_IGNORE_PATHS` | Additional globs ignored by checker rules. |

## 3. Compiled Outputs

1. **`styles/surface/surface.generated.css`** — Pure W3C CSS under `@layer surface` with Contract Manifest header, `light-dark()` + legacy fallback elevation, optional `corner-shape`, glass, layers, scrollbar, and semantic roles.
2. **`styles/surface/surface.contract.json`** — Machine-readable sidecar (`contractVersion: 1`, `socket: "surface"`, `specVersion: "2.0"`).
3. **`styles/surface/surface.tailwind.css`** — Optional `@theme inline` radius/shadow bridge + `@utility surface-drop-*`, `@utility surface-glass-*`, `@utility surface-z-*`.

## 4. Checker Rules (`@satisium/design-checker`)

When `surface.contract.json` is discovered, `checkSurfaceRules()` enforces:

- `surface/arbitrary-bracket` — bans `rounded-[*]` and `shadow-[*]`.
- `surface/dead-box-shadow` — bans `shadow-(2xs|xs|sm|md|lg|xl|2xl|inner)` when `zeroDefaultShadows` is true or `elevation.mode !== "box"`.
- `surface/manual-dark-drop-shadow` — bans `dark:drop-shadow-none` in `drop` + `darkMode: "none"` mode.
- `surface/raw-drop-shadow` — bans raw `drop-shadow-*` in `drop` mode in favor of `surface-drop-*`.
- `surface/arbitrary-z-index` — bans `z-[*]` when `layers` is defined.
- `surface/raw-backdrop-blur` — bans raw `backdrop-blur-*` when `glass.blur` is defined.
- `surface/border-policy` — flags bare `border` / `border-(t|r|b|l|x|y|s|e|2|4)` when `borders.default === "none"` (using configured severity).

Suppress intentional exceptions with:

```tsx
{/* surface-engine-ignore: intentional hairline divider */}
<hr className="border-t" />
```

## 5. Canonical `@layer` Order

```css
@layer theme, base, surface, color.base, type.base, type.role, motion.base, components, color.safety, type.safety, motion.safety, utilities;

@import "../styles/typeset.css" layer(type.base);
```
