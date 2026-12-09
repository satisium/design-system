export default {
  preset: "neutral",
  baseScope: "app",
  adapters: {
    tailwindV4: true,
  },
  fonts: {
    sans: { hostVar: "--font-inter", fallback: "system-ui, -apple-system, sans-serif" },
    mono: { hostVar: "--font-geist-mono", fallback: "ui-monospace, SFMono-Regular, monospace" },
  },
  tags: {
    h1: {
      font: "sans",
      size: { min: 1.75, max: 2.25, unit: "svi" },
      leading: 1.12,
      weight: 600,
      tracking: "-0.025em",
      wrap: "balance",
    },
    h2: {
      font: "sans",
      size: { min: 1.375, max: 1.625, unit: "svi" },
      leading: 1.2,
      weight: 600,
      tracking: "-0.02em",
      wrap: "balance",
    },
    h3: { font: "sans", size: 1.125, leading: 1.25, weight: 600, tracking: "-0.015em" },
    h4: { font: "sans", size: 1.0, leading: 1.3, weight: 600 },
    h5: { font: "sans", size: 0.9375, leading: 1.35, weight: 600 },
    h6: { font: "sans", size: 0.875, leading: 1.4, weight: 600 },
    p: { font: "sans", size: 0.9375, leading: 1.6, weight: 400, wrap: "pretty" },
    small: { font: "sans", size: 0.75, leading: 1.4, weight: 400 },
    code: { font: "mono", size: 0.875, leading: 1.5, weight: 400 },
    input: { font: "sans", size: 0.875, leading: 1.4, iosZoomSafe: true },
  },
  roles: {
    "title-sm": { font: "sans", size: 1.0, leading: 1.25, weight: 600, tracking: "-0.01em" },
    "body-sm": { font: "sans", size: 0.875, leading: 1.45, weight: 400 },
    "body-xs": { font: "sans", size: 0.75, leading: 1.4, weight: 400 },
    "mono-sm": { font: "mono", size: 0.8125, leading: 1.4, weight: 400 },
    label: { font: "sans", size: 0.875, leading: 1.2, weight: 500, trim: true },
    caption: { font: "sans", size: 0.75, leading: 1.4, weight: 400 },
    eyebrow: {
      font: "mono",
      size: 0.75,
      leading: 1.2,
      weight: 500,
      tracking: "0.08em",
      transform: "uppercase",
      trim: true,
    },
  },
  scopes: {
    app: {
      paths: ["src/app/(app)/**", "src/components/app/**"],
      exclusiveRoles: {
        kpi: { font: "sans", size: 1.75, leading: 1.1, weight: 600, numeric: "tabular-nums" },
      },
    },
    landing: {
      paths: ["src/app/(marketing)/**", "src/components/landing/**"],
      exclusiveRoles: {
        heroDisplay: {
          font: "sans",
          size: { min: 2.25, max: 3.5, unit: "svi" },
          leading: 1.05,
          weight: 600,
          tracking: "-0.03em",
          wrap: "balance",
        },
      },
    },
  },
};
