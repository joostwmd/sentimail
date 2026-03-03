import { CapabilityNotSupported } from "@sentimail/shared-types";
import type { ProviderAdapter, SendResult } from "@sentimail/shared-types";
import { afterEach, describe, expect, test } from "vitest";

import { emailCore } from "../email-core.js";
import {
  clearRegistryForTesting,
  registerAdapter,
} from "../registry.js";

function createMockAdapter(overrides: Partial<ProviderAdapter> = {}): ProviderAdapter {
  return {
    id: "resend",
    capabilities: {
      supportsTemplates: false,
      supportsTemplateSend: false,
      supportsHtmlSend: true,
      supportsWebhookVerification: false,
      supportsApiKeyManagement: false,
      supportsListTemplates: false,
    },
    send: async () => ({ success: true, ok: true }),
    verifyAndNormalizeWebhook: async () => ({
      type: "email.received",
      provider: "resend",
      providerEventId: "evt_1",
      timestamp: new Date().toISOString(),
      payload: {},
      raw: {},
    }),
    ...overrides,
  };
}

describe("emailCore.sendEmail", () => {
  afterEach(() => {
    clearRegistryForTesting();
  });

  test("delegates to adapter and returns SendResult when capabilities match", async () => {
    const result: SendResult = { ok: true, providerMessageId: "msg_123" };
    const adapter = createMockAdapter({
      send: async () => result,
    });
    registerAdapter(adapter);

    const payload = {
      from: "noreply@example.com",
      to: ["user@example.com"],
      subject: "Test",
      html: "<p>Hi</p>",
    };

    const got = await emailCore.sendEmail("org_1", payload, {
      apiKey: "sk_test",
    });

    expect(got).toEqual(result);
  });

  test("throws CapabilityNotSupported when payload has html and adapter lacks supportsHtmlSend", async () => {
    const adapter = createMockAdapter({
      capabilities: {
        supportsTemplates: false,
        supportsTemplateSend: false,
        supportsHtmlSend: false,
        supportsWebhookVerification: false,
        supportsApiKeyManagement: false,
        supportsListTemplates: false,
      },
    });
    registerAdapter(adapter);

    const payload = {
      from: "noreply@example.com",
      to: ["user@example.com"],
      subject: "Test",
      html: "<p>Hi</p>",
    };

    await expect(
      emailCore.sendEmail("org_1", payload, { apiKey: "sk_test" }),
    ).rejects.toThrow(CapabilityNotSupported);
  });

  test("throws CapabilityNotSupported when payload has templateId and adapter lacks supportsTemplateSend", async () => {
    const adapter = createMockAdapter({
      capabilities: {
        supportsTemplates: false,
        supportsTemplateSend: false,
        supportsHtmlSend: true,
        supportsWebhookVerification: false,
        supportsApiKeyManagement: false,
        supportsListTemplates: false,
      },
    });
    registerAdapter(adapter);

    const payload = {
      from: "noreply@example.com",
      to: ["user@example.com"],
      subject: "Test",
      templateId: "tmpl_1",
    };

    await expect(
      emailCore.sendEmail("org_1", payload, { apiKey: "sk_test" }),
    ).rejects.toThrow(CapabilityNotSupported);
  });

  test("throws CapabilityNotSupported when payload has templateData and adapter lacks supportsTemplateSend", async () => {
    const adapter = createMockAdapter({
      capabilities: {
        supportsTemplates: false,
        supportsTemplateSend: false,
        supportsHtmlSend: true,
        supportsWebhookVerification: false,
        supportsApiKeyManagement: false,
        supportsListTemplates: false,
      },
    });
    registerAdapter(adapter);

    const payload = {
      from: "noreply@example.com",
      to: ["user@example.com"],
      subject: "Test",
      templateData: { name: "Alice" },
    };

    await expect(
      emailCore.sendEmail("org_1", payload, { apiKey: "sk_test" }),
    ).rejects.toThrow(CapabilityNotSupported);
  });

  test("throws when no adapter registered", async () => {
    const payload = {
      from: "noreply@example.com",
      to: ["user@example.com"],
      text: "Plain text only",
    };

    await expect(
      emailCore.sendEmail("org_1", payload, { apiKey: "sk_test" }),
    ).rejects.toThrow(/No adapter registered/);
  });

  test("text-only payload succeeds when adapter lacks supportsHtmlSend (no capability violation)", async () => {
    const adapter = createMockAdapter({
      capabilities: {
        supportsTemplates: false,
        supportsTemplateSend: false,
        supportsHtmlSend: false,
        supportsWebhookVerification: false,
        supportsApiKeyManagement: false,
        supportsListTemplates: false,
      },
    });
    registerAdapter(adapter);

    const payload = {
      from: "noreply@example.com",
      to: ["user@example.com"],
      text: "Plain text only",
    };

    const got = await emailCore.sendEmail("org_1", payload, {
      apiKey: "sk_test",
    });

    expect(got.ok).toBe(true);
  });
});
