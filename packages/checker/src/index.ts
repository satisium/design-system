export const CHECKER_PACKAGE_STATUS = "lexer-ready" as const;

export { classifyFileKind, isIgnoredLine, lexCss, lexFile, lexMarkupScript } from "./lexer.js";
export type {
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
