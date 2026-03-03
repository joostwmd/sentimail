// Public export surface for @sentimail/email-core

export { registerAdapter } from "./registry.js";
export { emailCore } from "./email-core.js";

// Type re-exports — consumers can import from @sentimail/email-core without depending on shared-types directly
export type {
  EmailPayload,
  NormalizedWebhookEvent,
  NormalizedTemplate,
  ProviderAdapter,
  ProviderCapabilities,
  SendResult,
} from "@sentimail/shared-types";

// Error classes used by email-core callers
export {
  ApiKeyDeleteError,
  CapabilityNotSupported,
  ProviderAuthError,
  ProviderRateLimitError,
  ProviderServerError,
  WebhookVerificationError,
} from "@sentimail/shared-types";
