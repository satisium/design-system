export type VirtualFileMap = Readonly<Record<string, string>>;

export type SocketName = "color" | "type" | "motion" | "surface";

export interface Diagnostic {
  readonly level: "warning" | "error";
  readonly code: string;
  readonly message: string;
  readonly path?: string;
}

export interface ContractSidecarBase {
  readonly contractVersion: 1;
  readonly socket: Exclude<SocketName, "surface">;
  readonly specVersion: string;
}

export interface CompileResult<TMeta = undefined> {
  readonly files: VirtualFileMap;
  readonly diagnostics: readonly Diagnostic[];
  readonly meta?: TMeta;
}

/** Error thrown when configuration schemas or compiler invariants fail. */
export class DesignSystemError extends Error {
  readonly code: string;
  readonly path?: string;

  constructor(code: string, message: string, path?: string) {
    super(message);
    this.name = "DesignSystemError";
    this.code = code;
    if (path !== undefined) {
      this.path = path;
    }
  }
}

export interface SurfaceConfig {
  readonly radius?: string;
}
