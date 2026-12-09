export default {
  preset: "neutral",
  standard: "shadcn",
  baseScope: "app",
  adapters: {
    tailwindV4: {
      enabled: true,
      allowBlackWhiteScrims: true,
    },
  },
  modes: {
    light: { scheme: "light", default: true, invertTo: "dark" },
    sepia: { scheme: "light", extendsMode: "light", invertTo: "dim" },
    dark: { scheme: "dark", invertTo: "light" },
    dim: { scheme: "dark", extendsMode: "dark", invertTo: "sepia" },
  },
  tokens: {
    background: {
      light: "oklch(0.985 0 0)",
      sepia: "oklch(0.965 0.014 82)",
      dark: "oklch(0.135 0 0)",
      dim: "oklch(0.195 0.008 250)",
    },
    foreground: {
      light: "oklch(0.145 0 0)",
      sepia: "oklch(0.205 0.018 70)",
      dark: "oklch(0.965 0 0)",
      dim: "oklch(0.935 0.006 250)",
    },
    card: {
      light: "oklch(1.000 0 0)",
      sepia: "oklch(0.985 0.010 82)",
      dark: "oklch(0.165 0 0)",
      dim: "oklch(0.225 0.008 250)",
    },
    "card-foreground": { alias: "foreground" },
    popover: { alias: "card" },
    "popover-foreground": { alias: "foreground" },
    primary: {
      light: "oklch(0.180 0 0)",
      sepia: "oklch(0.250 0.025 65)",
      dark: "oklch(0.965 0 0)",
      dim: "oklch(0.935 0.008 250)",
    },
    "primary-foreground": {
      light: "oklch(0.985 0 0)",
      sepia: "oklch(0.980 0.010 82)",
      dark: "oklch(0.145 0 0)",
      dim: "oklch(0.175 0.008 250)",
    },
    secondary: {
      light: "oklch(0.945 0 0)",
      sepia: "oklch(0.920 0.016 80)",
      dark: "oklch(0.220 0 0)",
      dim: "oklch(0.270 0.010 250)",
    },
    "secondary-foreground": { alias: "foreground" },
    muted: { alias: "secondary" },
    "muted-foreground": {
      light: "oklch(0.450 0 0)",
      sepia: "oklch(0.440 0.020 72)",
      dark: "oklch(0.710 0 0)",
      dim: "oklch(0.720 0.010 250)",
    },
    accent: { alias: "secondary" },
    "accent-foreground": { alias: "foreground" },
    destructive: {
      light: "oklch(0.500 0.195 27.325)",
      sepia: "oklch(0.490 0.185 27.325)",
      dark: "oklch(0.520 0.195 25.331)",
      dim: "oklch(0.520 0.185 25.331)",
    },
    "destructive-foreground": {
      light: "oklch(0.985 0 0)",
      sepia: "oklch(0.985 0 0)",
      dark: "oklch(0.985 0 0)",
      dim: "oklch(0.985 0 0)",
    },
    border: {
      light: "oklch(0.895 0 0)",
      sepia: "oklch(0.860 0.018 78)",
      dark: "oklch(0.265 0 0)",
      dim: "oklch(0.310 0.012 250)",
    },
    input: { alias: "border" },
    ring: { alias: "primary" },
  },
  scopes: {
    app: {
      paths: ["src/app/(app)/**", "src/components/app/**"],
      exclusiveTokens: {
        "rail-bg": {
          light: "oklch(0.960 0 0)",
          sepia: "oklch(0.940 0.015 80)",
          dark: "oklch(0.115 0 0)",
          dim: "oklch(0.170 0.008 250)",
        },
      },
    },
    landing: {
      paths: ["src/app/(marketing)/**", "src/components/landing/**"],
      exclusiveTokens: {
        "hero-glow": {
          light: "oklch(0.940 0.010 250)",
          sepia: "oklch(0.925 0.022 75)",
          dark: "oklch(0.210 0.020 250)",
          dim: "oklch(0.255 0.022 250)",
        },
      },
    },
  },
};
