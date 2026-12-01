// Typed error class for Tsukumogami.
// Fatal errors throw TsukumogamiError; non-fatal issues are appended to warnings.

export type TsukumogamiErrorCode =
  | "NOT_A_GIT_REPO"
  | "INVALID_PATH"
  | "FILE_SKIPPED"
  | "BLAME_FAILED"
  | "REGISTRY_FAILED"
  | "REGISTRY_CAP"
  | "CONFIG_INVALID"
  | "PREVIOUS_IGNORED"
  | "SCHEMA_MISMATCH"
  | "UNEXPECTED";

export class TsukumogamiError extends Error {
  readonly code: TsukumogamiErrorCode;

  constructor(code: TsukumogamiErrorCode, message: string, options?: ErrorOptions) {
    super(message, options);
    this.code = code;
    this.name = "TsukumogamiError";
  }
}
