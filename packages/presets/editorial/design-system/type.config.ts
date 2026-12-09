export default {
  preset: "editorial",
  baseScope: "app",
  adapters: {
    tailwindV4: true,
  },
  fonts: {
    display: { hostVar: "--font-newsreader", fallback: "Georgia, 'Times New Roman', serif" },
    sans: { hostVar: "--font-inter", fallback: "system-ui, -apple-system, sans-serif" },
    mono: { hostVar: "--font-jetbrains-mono", fallback: "ui-monospace, SFMono-Regular, monospace" },
  },
  tags: {
    h1: {
      font: "display",
      size: { min: 1.875, max: 2.5, unit: "svi" },
      leading: 1.08,
      weight: 500,
      tracking: "-0.02em",
      wrap: "balance",
    },
    h2: {
      font: "display",
      size: { min: 1.5, max: 1.875, unit: "svi" },
      leading: 1.15,
      weight: 500,
      tracking: "-0.015em",
      wrap: "balance",
    },
    h3: { font: "display", size: 1.25, leading: 1.22, weight: 500 },
    h4: { font: "sans", size: 1.0, leading: 1.3, weight: 600 },
    h5: { font: "sans", size: 0.9375, leading: 1.35, weight: 600 },
    h6: { font: "sans", size: 0.875, leading: 1.4, weight: 600 },
    p: { font: "sans", size: 0.9375, leading: 1.65, weight: 400, wrap: "pretty" },
    small: { font: "sans", size: 0.75, leading: 1.45, weight: 400 },
    code: { font: "mono", size: 0.875, leading: 1.5, weight: 400 },
    input: { font: "sans", size: 0.875, leading: 1.4, iosZoomSafe: true },
  },
  roles: {
    "title-sm": { font: "display", size: 1.0625, leading: 1.25, weight: 500 },
    "body-sm": { font: "sans", size: 0.875, leading: 1.5, weight: 400 },
    "body-xs": { font: "sans", size: 0.75, leading: 1.45, weight: 400 },
    "mono-sm": { font: "mono", size: 0.8125, leading: 1.4, weight: 400 },
    label: { font: "sans", size: 0.875, leading: 1.2, weight: 500, trim: true },
    caption: { font: "sans", size: 0.75, leading: 1.45, weight: 400 },
    eyebrow: {
      font: "mono",
      size: 0.75,
      leading: 1.2,
      weight: 500,
      tracking: "0.1em",
      transform: "uppercase",
      trim: true,
    },
  },
  scopes: {
    app: {
      paths: ["src/app/(app)/**", "src/components/app/**"],
      exclusiveRoles: {
        kpi: { font: "display", size: 1.875, leading: 1.1, weight: 500, numeric: "tabular-nums" },
      },
    },
    landing: {
      paths: ["src/app/(marketing)/**", "src/components/landing/**"],
      exclusiveRoles: {
        heroDisplay: {
          font: "display",
          size: { min: 2.5, max: 3.75, unit: "svi" },
          leading: 1.02,
          weight: 500,
          tracking: "-0.025em",
          wrap: "balance",
        },
      },
    },
  },
};
