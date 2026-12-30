export class ValidationError extends Error {
  constructor(code, message, options) {
    super(message, options?.cause === undefined ? undefined : { cause: options.cause });
    this.name = "ValidationError";
    this.code = code;
    this.modelKind = options.modelKind;
    this.issues = options.issues;
    if (options.cause !== undefined) {
      this.cause = options.cause;
    }
  }
}
