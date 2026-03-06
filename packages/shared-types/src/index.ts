// Public export surface for @sentimail/shared-types
export type { AnalysisDetails } from "./analysis-details.js";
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
export {
  isBounceEvent,
  isClickEvent,
  isDeliveryEvent,
  isFailureEvent,
} from "./normalized-webhook-event.js";
export type {
  BaseNormalizedEvent,
  BounceData,
  BounceType,
  ClickData,
  EmailBouncedEvent,
  EmailClickedEvent,
  EmailComplainedEvent,
  EmailDeliveredEvent,
  EmailDelayedEvent,
  EmailFailedEvent,
  EmailOpenedEvent,
  EmailSentEvent,
  FailureData,
  NormalizedWebhookEvent,
  NormalizedWebhookPayload,
  UnknownNormalizedEvent,
} from "./normalized-webhook-event.js";
export type {
  NormalizedTemplate,
  NormalizedTemplateDetail,
  TemplateVariable,
} from "./normalized-template.js";
export type { QueueConfig } from "./queue-config.js";
export { createQueueConfig } from "./queue-config.js";
export type { ProviderAdapter } from "./provider-adapter.js";
export type { ProviderCapabilities } from "./provider-capabilities.js";
export type { SendResult } from "./send-result.js";
export {
  SUPPORTED_PROVIDER_OPTIONS,
} from "./supported-provider.js";
export type { SupportedProvider, SupportedProviderOption } from "./supported-provider.js";
