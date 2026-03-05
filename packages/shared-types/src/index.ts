// Public export surface for @sentimail/shared-types
export type { AnalysisResult } from "./analysis-result.js";
export {
  ApiKeyDeleteError,
  CapabilityNotSupported,
  ProviderAuthError,
  ProviderRateLimitError,
  ProviderServerError,
  WebhookVerificationError,
} from "./errors.js";
export type { EmailJobData } from "./email-job-data.js";
export type { EmailPayload } from "./email-payload.js";
export type { NormalizedWebhookEvent } from "./normalized-webhook-event.js";
export type { NormalizedTemplate } from "./normalized-template.js";
export type { ProviderAdapter } from "./provider-adapter.js";
export type { ProviderCapabilities } from "./provider-capabilities.js";
export type { SendResult } from "./send-result.js";
export type { SupportedProvider } from "./supported-provider.js";
