export const CHECKER_PACKAGE_STATUS = "ready" as const;

export {
  GUARD_PACKAGE_SPEC,
  GUARD_UPGRADE_HINT,
  REGISTRY_HOMEPAGE,
  REGISTRY_NAME,
} from "./branding.js";
export { buildStandaloneChecker } from "./build-checker.js";
export {
  ContractVersionMismatchError,
  DEFAULT_CHECKER_IGNORE_PATHS,
  globToRegExp,
  loadWorkspaceContracts,
  matchesAnyGlob,
  normalizePosixPath,
  resolveMatchedScopes,
  SUPPORTED_CONTRACT_VERSION,
  type ColorScopeContract,
  type ColorSidecarContract,
  type LoadedSocketContract,
  type MotionScopeContract,
  type MotionSidecarContract,
  type SurfaceSidecarContract,
  type TypeScopeContract,
  type TypeSidecarContract,
  type WorkspaceContracts,
} from "./contracts.js";
export {
  checkSourceFile,
  evaluateLexedFile,
  shouldIgnoreFile,
  type EvaluateOptions,
} from "./evaluate.js";
export { classifyFileKind, isIgnoredLine, lexCss, lexFile, lexMarkupScript } from "./lexer.js";
export { checkColorRules, isTailwindColorUtility, type ColorRuleOptions } from "./rules/color.js";
export {
  findIdentifierLines,
  parseTailwindToken,
  type ParsedTailwindToken,
} from "./rules/helpers.js";
export { checkMotionRules, type MotionRuleOptions } from "./rules/motion.js";
export { checkShadcnGuardRules } from "./rules/shadcn-guard.js";
export { checkSurfaceRules, type SurfaceRuleOptions } from "./rules/surface-spacing.js";
export { checkTypographyRules, type TypographyRuleOptions } from "./rules/typography.js";
export { runChecker, type RunCheckerOptions, type RunCheckerResult } from "./runner.js";
export {
  CANONICAL_VERIFY_CMD,
  CLI_SKILL_ORDER,
  cliSkills,
  getAllSkillTemplates,
  getSkillTemplate,
  SKILL_ORDER,
  SKILL_TEMPLATES,
  type CliSkillName,
  type DesignSkillName,
  type DesignSkillTemplate,
} from "./templates/skills.js";
export { DEFAULT_CHECKER_PROFILE, getRuleProfile, RULE_PROFILES } from "./types.js";
export type {
  CheckerProfile,
  CheckerSocket,
  ClassToken,
  CssDeclarationToken,
  CssLayerStatement,
  CssVarRefToken,
  DataAttributeToken,
  FileKind,
  IdentifierOccurrence,
  IgnoreDirective,
  IgnoreSocket,
  InlineSpringToken,
  InlineStyleToken,
  LexedFile,
  Violation,
  ViolationSeverity,
} from "./types.js";
