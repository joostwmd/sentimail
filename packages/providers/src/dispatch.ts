import {
  type EmailPayload,
  type NormalizedTemplate,
  type NormalizedTemplateDetail,
  type NormalizedWebhookEvent,
  type SendResult,
  type SupportedProvider,
  CapabilityNotSupported,
} from "@sentimail/shared-types";

import { getAdapter } from "./router.js";

export async function sendEmail(opts: {
  provider: SupportedProvider;
  payload: EmailPayload;
  apiKey: string;
}): Promise<SendResult> {
  const { provider, payload, apiKey } = opts;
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

  return adapter.send(payload, { apiKey });
}

export async function verifyWebhook(opts: {
  provider: string;
  rawBody: string;
  headers: Record<string, string>;
  webhookSecret: string;
}): Promise<NormalizedWebhookEvent> {
  const { provider, rawBody, headers, webhookSecret } = opts;
  const adapter = getAdapter(provider);

  if (!adapter.capabilities.supportsWebhookVerification) {
    throw new CapabilityNotSupported(
      "Provider does not support webhook verification",
    );
  }

  return adapter.verifyAndNormalizeWebhook(rawBody, headers, webhookSecret);
}

export async function listTemplates(opts: {
  provider: string;
  apiKey: string;
}): Promise<NormalizedTemplate[]> {
  const { provider, apiKey } = opts;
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

  return adapter.listTemplates({ apiKey });
}

export async function getTemplate(opts: {
  provider: string;
  templateId: string;
  apiKey: string;
}): Promise<NormalizedTemplateDetail> {
  const { provider, templateId, apiKey } = opts;
  const adapter = getAdapter(provider);

  if (!adapter.capabilities.supportsGetTemplate) {
    throw new CapabilityNotSupported(
      "Provider does not support getting template details",
    );
  }

  if (adapter.getTemplate == null) {
    throw new CapabilityNotSupported(
      "Provider does not implement getTemplate",
    );
  }

  return adapter.getTemplate(templateId, { apiKey });
}

export async function createApiKey(opts: {
  provider: string;
  name: string;
  permission: "full_access" | "sending_access";
}): Promise<{ id: string; secret: string }> {
  const { provider, name, permission } = opts;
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

export async function deleteApiKey(opts: {
  provider: string;
  keyId: string;
  apiKey: string;
}): Promise<void> {
  const { provider, keyId, apiKey } = opts;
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

  return adapter.deleteApiKey(keyId, { apiKey });
}
