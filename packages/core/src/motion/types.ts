import type { ContractSidecarBase, VirtualFileMap } from "../shared/types.js";

export type MotionTarget = "react" | "vue" | "svelte" | "astro" | "solid" | "html";
export type MotionOverlayAdapterName = "radix" | "base-ui" | "react-aria" | "popover";
export type ExclusiveMotionIntentMode = "css-ssr-keyframes" | "viewport-reveal";
export type SpringDampingRegime = "underdamped" | "critically-damped" | "overdamped";
export type CubicBezierTuple = readonly [number, number, number, number];

export interface PhysicsSpringConfig {
  readonly stiffness: number;
  readonly damping: number;
  readonly mass?: number;
}

export interface PerceptualSpringConfig {
  readonly visualDuration: number;
  readonly bounce?: number;
  readonly mass?: number;
}

export type SpringConfig = PhysicsSpringConfig | PerceptualSpringConfig;

export interface CanonicalSpringParams {
  readonly stiffness: number;
  readonly damping: number;
  readonly mass: number;
}

export interface LinearStopPoint {
  /** Normalized time in [0, 1]. */
  readonly t: number;
  /** Spring output displacement value. */
  readonly y: number;
}

export interface SolvedSpring {
  readonly params: CanonicalSpringParams;
  readonly omega0: number;
  readonly zeta: number;
  readonly regime: SpringDampingRegime;
  readonly peak: number;
  readonly settleMs: number;
  readonly perceptualMs: number;
  readonly linearPoints: readonly LinearStopPoint[];
  readonly linearCss: string;
  readonly fallbackBezier: CubicBezierTuple;
  readonly fallbackBezierCss: string;
}

export type MotionCurveInput = string | CubicBezierTuple;

export interface MotionIntentConfig {
  readonly durationMs?: number;
  readonly curve?: string;
  readonly spring?: string;
  readonly pressScale?: number;
  readonly scale?: number;
  readonly distancePx?: number;
  readonly mode?: ExclusiveMotionIntentMode;
}

export interface TailwindV4MotionAdapterOptions {
  readonly enabled: boolean;
}

export interface MotionAdaptersConfig {
  readonly tailwindV4?: boolean | TailwindV4MotionAdapterOptions;
  readonly overlays?: readonly MotionOverlayAdapterName[];
  readonly viewTransitions?: boolean;
  readonly waapi?: boolean;
}

export interface MotionScopeConfig {
  readonly paths?: readonly string[];
  readonly springs?: Readonly<Record<string, SpringConfig>>;
  readonly curves?: Readonly<Record<string, MotionCurveInput>>;
  readonly intents?: Readonly<Record<string, Partial<MotionIntentConfig>>>;
  readonly exclusiveIntents?: Readonly<Record<string, MotionIntentConfig>>;
}

export interface MotionPanelIntentConfig {
  readonly flankMs?: number;
  readonly collapseMs?: number;
  readonly stageMs?: number;
  readonly curve?: string;
}

export interface MotionConfig {
  readonly preset?: string;
  readonly extends?: string | readonly string[];
  readonly target?: MotionTarget;
  readonly baseScope?: string;
  readonly exitRatio?: number;
  readonly reducedDurationMs?: number;
  readonly staggerStepMs?: number;
  readonly staggerCap?: number;
  readonly adapters?: MotionAdaptersConfig;
  readonly springs: Readonly<Record<string, SpringConfig>>;
  readonly curves: Readonly<Record<string, MotionCurveInput>>;
  readonly intents: Readonly<Record<string, MotionIntentConfig>>;
  readonly panel?: MotionPanelIntentConfig;
  readonly scopes?: Readonly<Record<string, MotionScopeConfig>>;
  readonly ignorePaths?: readonly string[];
}

export type PartialMotionConfig = Partial<MotionConfig>;
export type ResolvedMotionChain = ReadonlyArray<PartialMotionConfig | null | undefined>;

export interface MotionScopeSidecar {
  readonly paths: readonly string[];
  readonly exclusiveAttributes: readonly string[];
  readonly exclusiveExports: readonly string[];
}

export interface MotionContractSidecar extends ContractSidecarBase {
  readonly socket: "motion";
  readonly specVersion: "1.7";
  readonly tailwindV4Enabled: boolean;
  readonly scopes: Readonly<Record<string, MotionScopeSidecar>>;
  readonly ignorePaths: readonly string[];
}

export interface ResolvedMotionCurve {
  readonly tuple: CubicBezierTuple;
  readonly css: string;
}

export interface ResolvedMotionIR {
  readonly specVersion: "1.7";
  readonly presetName: string;
  readonly baseScope: string;
  readonly exitRatio: number;
  readonly reducedDurationMs: number;
  readonly staggerStepMs: number;
  readonly staggerCap: number;
  readonly scopeOrder: readonly string[];
  readonly scopePaths: Readonly<Record<string, readonly string[]>>;
  readonly springOrder: readonly string[];
  readonly curveOrder: readonly string[];
  readonly springsByScope: Readonly<Record<string, Readonly<Record<string, SolvedSpring>>>>;
  readonly curvesByScope: Readonly<Record<string, Readonly<Record<string, ResolvedMotionCurve>>>>;
  readonly exclusiveIntentsByScope: Readonly<
    Record<string, Readonly<Record<string, MotionIntentConfig>>>
  >;
  readonly exclusiveAttributesByScope: Readonly<Record<string, readonly string[]>>;
  readonly exclusiveExportsByScope: Readonly<Record<string, readonly string[]>>;
  readonly tailwindV4Enabled: boolean;
  readonly overlays: readonly MotionOverlayAdapterName[];
  readonly viewTransitions: boolean;
  readonly waapi: boolean;
  readonly ignorePaths: readonly string[];
}

export type MotionAdapter<TOpts = unknown> = (
  ir: ResolvedMotionIR,
  options: TOpts,
) => VirtualFileMap;
