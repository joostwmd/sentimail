export class CapabilityNotSupported extends Error {
  override readonly name = "CapabilityNotSupported"

  constructor(message: string) {
    super(message)
    Object.setPrototypeOf(this, CapabilityNotSupported.prototype)
  }
}

export class WebhookVerificationError extends Error {
  override readonly name = "WebhookVerificationError"

  constructor(message: string) {
    super(message)
    Object.setPrototypeOf(this, WebhookVerificationError.prototype)
  }
}

export class ProviderAuthError extends Error {
  override readonly name = "ProviderAuthError"

  constructor(message: string) {
    super(message)
    Object.setPrototypeOf(this, ProviderAuthError.prototype)
  }
}

export class ProviderRateLimitError extends Error {
  override readonly name = "ProviderRateLimitError"

  constructor(message: string) {
    super(message)
    Object.setPrototypeOf(this, ProviderRateLimitError.prototype)
  }
}

export class ProviderServerError extends Error {
  override readonly name = "ProviderServerError"

  constructor(message: string) {
    super(message)
    Object.setPrototypeOf(this, ProviderServerError.prototype)
  }
}

export class ApiKeyDeleteError extends Error {
  override readonly name = "ApiKeyDeleteError"

  constructor(message: string) {
    super(message)
    Object.setPrototypeOf(this, ApiKeyDeleteError.prototype)
  }
}
