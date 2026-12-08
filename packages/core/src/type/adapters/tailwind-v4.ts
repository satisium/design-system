import { createVirtualFileMap } from "../../shared/virtual-fs.js";
import type { ResolvedTypeIR, TailwindV4TypeAdapterOptions, TypeAdapter } from "../types.js";

/** Opt-in Tailwind v4 `@theme inline` font-slot adapter for UI Typography Engine v1.9. */
export const tailwindV4TypeAdapter: TypeAdapter<TailwindV4TypeAdapterOptions> = (
  ir: ResolvedTypeIR,
  options: TailwindV4TypeAdapterOptions,
) => {
  if (!options.enabled) {
    return createVirtualFileMap({});
  }

  const lines: string[] = [
    "/* Optional Tailwind v4 Adapter — Type Engine v1.9 */",
    "@theme inline {",
  ];

  for (const slot of ir.fontSlotOrder) {
    lines.push(`  --font-${slot}: var(--type-font-${slot});`);
  }

  lines.push("}");

  return createVirtualFileMap({
    "styles/type/type.tailwind.css": lines.join("\n"),
  });
};
