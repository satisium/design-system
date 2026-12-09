export default {
  preset: "editorial",
  baseScope: "app",
  exitRatio: 0.75,
  reducedDurationMs: 120,
  staggerStepMs: 40,
  staggerCap: 6,
  adapters: {
    tailwindV4: true,
    overlays: ["radix", "popover"],
    viewTransitions: false,
    waapi: false,
  },
  springs: {
    snappy: { stiffness: 360, damping: 32, mass: 1 },
    smooth: { stiffness: 250, damping: 30, mass: 1 },
    drawer: { stiffness: 300, damping: 35, mass: 1 },
  },
  curves: {
    out: "cubic-bezier(0.2, 0.9, 0.3, 1)",
    inOut: "cubic-bezier(0.65, 0, 0.35, 1)",
  },
  intents: {
    instant: { durationMs: 100, curve: "out" },
    micro: { durationMs: 150, curve: "out", pressScale: 0.98 },
    surface: { spring: "snappy", scale: 0.97, distancePx: 6 },
    overlay: { spring: "smooth" },
    drawer: { spring: "drawer" },
    layout: { spring: "snappy" },
  },
  scopes: {
    app: {
      paths: ["src/app/(app)/**", "src/components/app/**"],
    },
    landing: {
      paths: ["src/app/(marketing)/**", "src/components/landing/**"],
      springs: {
        smooth: { stiffness: 230, damping: 29, mass: 1 },
      },
      exclusiveIntents: {
        hero: { durationMs: 420, curve: "out", distancePx: 14, mode: "css-ssr-keyframes" },
        reveal: { spring: "smooth", distancePx: 18, mode: "viewport-reveal" },
      },
    },
  },
};
