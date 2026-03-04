import {
  type EmailPayload,
  type NormalizedTemplate,
  type NormalizedWebhookEvent,
  type SendResult,
  CapabilityNotSupported,
} from "@sentimail/shared-types";

import { getAdapter } from "./router.js";

export async function sendEmail(
  provider: string,
  payload: EmailPayload,
  opts: { apiKey: string },
): Promise<SendResult> {
  const adapter = getAdapter(provider);

  if (payload.html && !adapter.capabilities.supportsHtmlSend) {
    throw new CapabilityNotSupported(
      "Provider does not support HTML send",
    );
  }

  if (
    (payload.templateId || payload.templateData) &&
    !adapter.capabilities.supportsTemplateSend
  ) {
    throw new CapabilityNotSupported(
      "Provider does not support template send",
    );
  }

  return adapter.send(payload, { apiKey: opts.apiKey });
}

export async function verifyWebhook(
  provider: string,
  rawBody: string,
  headers: Record<string, string>,
  webhookSecret: string,
): Promise<NormalizedWebhookEvent> {
  const adapter = getAdapter(provider);

  if (!adapter.capabilities.supportsWebhookVerification) {
    throw new CapabilityNotSupported(
      "Provider does not support webhook verification",
    );
  }

  return adapter.verifyAndNormalizeWebhook(rawBody, headers, webhookSecret);
}

export async function listTemplates(
  provider: string,
  opts: { apiKey: string },
): Promise<NormalizedTemplate[]> {
  const adapter = getAdapter(provider);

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
}

export async function createApiKey(
  provider: string,
  name: string,
  permission: "full_access" | "sending_access",
): Promise<{ id: string; secret: string }> {
  const adapter = getAdapter(provider);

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
}

export async function deleteApiKey(
  provider: string,
  keyId: string,
  opts: { apiKey: string },
): Promise<void> {
  const adapter = getAdapter(provider);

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
}
