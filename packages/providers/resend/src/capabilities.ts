import type { ProviderCapabilities } from "@sentimail/shared-types";

export const resendCapabilities: ProviderCapabilities = {
  supportsTemplates: true,
  supportsTemplateSend: true,
  supportsHtmlSend: true,
  supportsWebhookVerification: true,
  supportsApiKeyManagement: true,
  supportsListTemplates: true,
  supportsGetTemplate: true,
};
