export class SecretNotFoundError extends Error {
  readonly code = "SECRET_NOT_FOUND";
  readonly statusCode = 404;

  constructor(path: string, cause?: unknown) {
    super(`Secret not found at path: ${path}`);
    this.name = "SecretNotFoundError";
    if (cause instanceof Error) {
      this.cause = cause;
    }
  }
}

export class VaultPermissionError extends Error {
  readonly code = "VAULT_PERMISSION";
  readonly statusCode = 403;

  constructor(path: string, cause?: unknown) {
    super(`Permission denied for path: ${path}`);
    this.name = "VaultPermissionError";
    if (cause instanceof Error) {
      this.cause = cause;
    }
  }
}

export class VaultConnectionError extends Error {
  readonly code = "VAULT_CONNECTION";

  constructor(message: string, cause?: unknown) {
    super(message);
    this.name = "VaultConnectionError";
    if (cause instanceof Error) {
      this.cause = cause;
    }
  }
}
