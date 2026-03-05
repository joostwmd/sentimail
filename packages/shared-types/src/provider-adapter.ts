import type { EmailPayload } from "./email-payload.js";
import type {
  NormalizedTemplate,
  NormalizedTemplateDetail,
} from "./normalized-template.js";
import type { NormalizedWebhookEvent } from "./normalized-webhook-event.js";
import type { ProviderCapabilities } from "./provider-capabilities.js";
import type { SendResult } from "./send-result.js";

export interface ProviderAdapter {
  readonly id: string
  readonly capabilities: ProviderCapabilities
  send(payload: EmailPayload, opts: { apiKey: string }): Promise<SendResult>
  verifyAndNormalizeWebhook(
    rawBody: string,
    headers: Record<string, string>,
    webhookSecret: string,
  ): Promise<NormalizedWebhookEvent>
  listTemplates?(opts: { apiKey: string }): Promise<NormalizedTemplate[]>
  getTemplate?(id: string, opts: { apiKey: string }): Promise<NormalizedTemplateDetail>
  createApiKey?(
    name: string,
    permission: "full_access" | "sending_access",
  ): Promise<{ id: string; secret: string }>
  deleteApiKey?(keyId: string, opts: { apiKey: string }): Promise<void>
}
