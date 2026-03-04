import {
  type EmailPayload,
  type NormalizedTemplate,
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
    console.log("sendEmail core", _orgId, payload, opts);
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

    console.log("send email via adapter");
    return adapter.send(payload, { apiKey: opts.apiKey });
  },

  async listTemplates(opts: { apiKey: string }): Promise<NormalizedTemplate[]> {
    const adapter = getAdapter();

    if (!adapter.capabilities.supportsListTemplates) {
      throw new CapabilityNotSupported(
        "Provider does not support listing templates",
      );
    }

    if (adapter.listTemplates == null) {
      throw new CapabilityNotSupported(
        "Provider does not implement listTemplates",
      );
    }

    return adapter.listTemplates(opts);
  },

  async createApiKey(
    name: string,
    permission: "full_access" | "sending_access",
  ): Promise<{ id: string; secret: string }> {
    const adapter = getAdapter();

    if (!adapter.capabilities.supportsApiKeyManagement) {
      throw new CapabilityNotSupported(
        "Provider does not support API key management",
      );
    }

    if (adapter.createApiKey == null) {
      throw new CapabilityNotSupported(
        "Provider does not implement createApiKey",
      );
    }

    return adapter.createApiKey(name, permission);
  },

  async deleteApiKey(
    keyId: string,
    opts: { apiKey: string },
  ): Promise<void> {
    const adapter = getAdapter();

    if (!adapter.capabilities.supportsApiKeyManagement) {
      throw new CapabilityNotSupported(
        "Provider does not support API key management",
      );
    }

    if (adapter.deleteApiKey == null) {
      throw new CapabilityNotSupported(
        "Provider does not implement deleteApiKey",
      );
    }

    return adapter.deleteApiKey(keyId, { apiKey: opts.apiKey });
  },
};
