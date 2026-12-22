import { createVirtualFileMap } from "../../shared/virtual-fs.js";
import type { ColorAdapter, ResolvedColorIR, TailwindV4ColorAdapterOptions } from "../types.js";

/** Opt-in Tailwind v4 `@theme inline` adapter for Color Engine v1.6. */
export const tailwindV4ColorAdapter: ColorAdapter<TailwindV4ColorAdapterOptions> = (
  ir: ResolvedColorIR,
  options: TailwindV4ColorAdapterOptions,
) => {
  if (!options.enabled) {
    return createVirtualFileMap({});
  }

  const lockPalette = options.lockPalette ?? false;
  const allowBlackWhiteScrims = options.allowBlackWhiteScrims ?? true;
  const lines: string[] = [
    "/* Optional Tailwind v4 Adapter — Color Engine v1.6 */",
    "@theme inline {",
  ];

  if (lockPalette) {
    lines.push("  /* Lock out arbitrary Tailwind color palettes (bg-zinc-*, text-slate-*) */");
    lines.push("  --color-*: initial;");
    lines.push("  --color-transparent: transparent;");
    lines.push("  --color-current: currentColor;");
    if (allowBlackWhiteScrims) {
      lines.push("  --color-black: #000000;");
      lines.push("  --color-white: #ffffff;");
    }
    lines.push("");
  }

  lines.push("  /* Semantic Shared Floor */");
  for (const token of ir.sharedTokens) {
    lines.push(`  --color-${token}: var(--${token});`);
  }

  const exclusiveTokens: string[] = [];
  for (const scope of ir.scopeOrder) {
    const scopeExclusives = ir.exclusiveTokensByScope[scope] ?? [];
    for (const token of scopeExclusives) {
      exclusiveTokens.push(token);
    }
  }

  if (exclusiveTokens.length > 0) {
    lines.push("");
    lines.push(
      "  /* Scope-Exclusive Tokens (Cross-scope path usage enforced via color.contract.json) */",
    );
    for (const token of exclusiveTokens) {
      lines.push(`  --color-${token}: var(--${token});`);
    }
  }

  lines.push("}");

  return createVirtualFileMap({
    "styles/color/color.tailwind.css": lines.join("\n"),
  });
};
