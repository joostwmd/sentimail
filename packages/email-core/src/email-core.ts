import {
  type EmailPayload,
  type NormalizedWebhookEvent,
  type SendResult,
  CapabilityNotSupported,
} from "@sentimail/shared-types";

import { getAdapter } from "./registry.js";

export const emailCore = {
  async verifyAndNormalizeWebhook(
    rawBody: string,
    headers: Record<string, string>,
    webhookSecret: string,
  ): Promise<NormalizedWebhookEvent> {
    const adapter = getAdapter();

    if (!adapter.capabilities.supportsWebhookVerification) {
      throw new CapabilityNotSupported(
        "Provider does not support webhook verification",
      );
    }

    return adapter.verifyAndNormalizeWebhook(rawBody, headers, webhookSecret);
  },

  async sendEmail(
    _orgId: string,
    payload: EmailPayload,
    opts: { apiKey: string },
  ): Promise<SendResult> {
    const adapter = getAdapter();

    // Capability check: HTML send
    if (payload.html && !adapter.capabilities.supportsHtmlSend) {
      throw new CapabilityNotSupported(
        "Provider does not support HTML send",
      );
    }

    // Capability check: template send
    if (
      (payload.templateId || payload.templateData) &&
      !adapter.capabilities.supportsTemplateSend
    ) {
      throw new CapabilityNotSupported(
        "Provider does not support template send",
      );
    }

    return adapter.send(payload, { apiKey: opts.apiKey });
  },
};
