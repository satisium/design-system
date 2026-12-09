export default {
  preset: "neutral",
  baseScope: "app",
  exitRatio: 0.72,
  reducedDurationMs: 120,
  staggerStepMs: 35,
  staggerCap: 6,
  adapters: {
    tailwindV4: true,
    overlays: ["radix", "popover"],
    viewTransitions: false,
    waapi: false,
  },
  springs: {
    snappy: { stiffness: 420, damping: 32, mass: 1 },
    smooth: { stiffness: 280, damping: 30, mass: 1 },
    drawer: { stiffness: 320, damping: 36, mass: 1 },
  },
  curves: {
    out: "cubic-bezier(0.22, 1, 0.36, 1)",
    inOut: "cubic-bezier(0.65, 0, 0.35, 1)",
  },
  intents: {
    instant: { durationMs: 90, curve: "out" },
    micro: { durationMs: 135, curve: "out", pressScale: 0.97 },
    surface: { spring: "snappy", scale: 0.96, distancePx: 6 },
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
        smooth: { stiffness: 220, damping: 28, mass: 1 },
      },
      exclusiveIntents: {
        hero: { durationMs: 380, curve: "out", distancePx: 14, mode: "css-ssr-keyframes" },
        reveal: { spring: "smooth", distancePx: 18, mode: "viewport-reveal" },
      },
    },
  },
};
