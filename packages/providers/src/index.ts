export { getAdapter, getSupportedProviders } from "./router.js";
export type { SupportedProvider } from "./router.js";

export {
  sendEmail,
  verifyWebhook,
  listTemplates,
  createApiKey,
  deleteApiKey,
} from "./dispatch.js";

export type {
  EmailPayload,
  NormalizedWebhookEvent,
  NormalizedTemplate,
  ProviderAdapter,
  ProviderCapabilities,
  SendResult,
} from "@sentimail/shared-types";

export {
  ApiKeyDeleteError,
  CapabilityNotSupported,
  ProviderAuthError,
  ProviderRateLimitError,
  ProviderServerError,
  WebhookVerificationError,
} from "@sentimail/shared-types";
