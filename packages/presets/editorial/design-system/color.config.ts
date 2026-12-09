export default {
  preset: "editorial",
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
    dark: { scheme: "dark", invertTo: "light" },
  },
  tokens: {
    background: {
      light: "oklch(0.975 0.012 80)",
      dark: "oklch(0.145 0.014 55)",
    },
    foreground: {
      light: "oklch(0.185 0.018 55)",
      dark: "oklch(0.945 0.012 78)",
    },
    card: {
      light: "oklch(0.992 0.008 82)",
      dark: "oklch(0.180 0.014 55)",
    },
    "card-foreground": { alias: "foreground" },
    popover: { alias: "card" },
    "popover-foreground": { alias: "foreground" },
    primary: {
      light: "oklch(0.420 0.140 28)",
      dark: "oklch(0.780 0.110 42)",
    },
    "primary-foreground": {
      light: "oklch(0.985 0.006 80)",
      dark: "oklch(0.145 0.015 40)",
    },
    secondary: {
      light: "oklch(0.925 0.018 76)",
      dark: "oklch(0.240 0.016 55)",
    },
    "secondary-foreground": { alias: "foreground" },
    muted: { alias: "secondary" },
    "muted-foreground": {
      light: "oklch(0.440 0.022 60)",
      dark: "oklch(0.720 0.016 74)",
    },
    accent: { alias: "secondary" },
    "accent-foreground": { alias: "foreground" },
    destructive: {
      light: "oklch(0.490 0.195 25)",
      dark: "oklch(0.520 0.190 25)",
    },
    "destructive-foreground": {
      light: "oklch(0.985 0.006 80)",
      dark: "oklch(0.985 0.006 80)",
    },
    border: {
      light: "oklch(0.865 0.020 74)",
      dark: "oklch(0.290 0.018 55)",
    },
    input: { alias: "border" },
    ring: { alias: "primary" },
  },
  scopes: {
    app: {
      paths: ["src/app/(app)/**", "src/components/app/**"],
      exclusiveTokens: {
        "rail-bg": {
          light: "oklch(0.945 0.016 78)",
          dark: "oklch(0.125 0.014 55)",
        },
      },
    },
    landing: {
      paths: ["src/app/(marketing)/**", "src/components/landing/**"],
      exclusiveTokens: {
        "hero-glow": {
          light: "oklch(0.930 0.032 62)",
          dark: "oklch(0.230 0.035 40)",
        },
      },
    },
  },
};
