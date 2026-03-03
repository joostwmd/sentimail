import {
  CapabilityNotSupported,
  WebhookVerificationError,
} from "@sentimail/shared-types";
import type {
  NormalizedTemplate,
  NormalizedWebhookEvent,
  ProviderAdapter,
  SendResult,
} from "@sentimail/shared-types";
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

describe("emailCore.verifyAndNormalizeWebhook", () => {
  afterEach(() => {
    clearRegistryForTesting();
  });

  test("delegates to adapter and returns NormalizedWebhookEvent when supportsWebhookVerification is true", async () => {
    const expected: NormalizedWebhookEvent = {
      type: "email.sent",
      provider: "resend",
      providerEventId: "evt_123",
      timestamp: "2025-03-03T12:00:00.000Z",
      payload: { emailId: "em_1", from: "noreply@example.com" },
      raw: {},
    };

    const adapter = createMockAdapter({
      capabilities: {
        supportsTemplates: false,
        supportsTemplateSend: false,
        supportsHtmlSend: true,
        supportsWebhookVerification: true,
        supportsApiKeyManagement: false,
        supportsListTemplates: false,
      },
      verifyAndNormalizeWebhook: async (
        rawBody,
        headers,
        webhookSecret,
      ) => {
        expect(rawBody).toBe("raw-body-string");
        expect(headers).toEqual({ "svix-signature": "sig_123" });
        expect(webhookSecret).toBe("whsec_secret");
        return expected;
      },
    });
    registerAdapter(adapter);

    const got = await emailCore.verifyAndNormalizeWebhook(
      "raw-body-string",
      { "svix-signature": "sig_123" },
      "whsec_secret",
    );

    expect(got).toEqual(expected);
  });

  test("throws CapabilityNotSupported when adapter lacks supportsWebhookVerification", async () => {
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

    await expect(
      emailCore.verifyAndNormalizeWebhook("body", {}, "secret"),
    ).rejects.toThrow(CapabilityNotSupported);
  });

  test("throws when no adapter registered", async () => {
    await expect(
      emailCore.verifyAndNormalizeWebhook("body", {}, "secret"),
    ).rejects.toThrow(/No adapter registered/);
  });

  test("WebhookVerificationError from adapter propagates to caller", async () => {
    const adapter = createMockAdapter({
      capabilities: {
        supportsTemplates: false,
        supportsTemplateSend: false,
        supportsHtmlSend: true,
        supportsWebhookVerification: true,
        supportsApiKeyManagement: false,
        supportsListTemplates: false,
      },
      verifyAndNormalizeWebhook: async () => {
        throw new WebhookVerificationError("Invalid signature");
      },
    });
    registerAdapter(adapter);

    await expect(
      emailCore.verifyAndNormalizeWebhook("body", {}, "secret"),
    ).rejects.toThrow(WebhookVerificationError);
  });
});

describe("emailCore.listTemplates", () => {
  afterEach(() => {
    clearRegistryForTesting();
  });

  test("delegates to adapter and returns NormalizedTemplate[] when supportsListTemplates and listTemplates exist", async () => {
    const templates: NormalizedTemplate[] = [
      {
        providerTemplateId: "tmpl_1",
        name: "Welcome",
        alias: "welcome",
        createdAt: "2025-03-03T12:00:00.000Z",
      },
    ];

    const adapter = createMockAdapter({
      capabilities: {
        supportsTemplates: false,
        supportsTemplateSend: false,
        supportsHtmlSend: true,
        supportsWebhookVerification: false,
        supportsApiKeyManagement: false,
        supportsListTemplates: true,
      },
      listTemplates: async (opts) => {
        expect(opts.apiKey).toBe("sk_test");
        return templates;
      },
    });
    registerAdapter(adapter);

    const got = await emailCore.listTemplates({ apiKey: "sk_test" });

    expect(got).toEqual(templates);
  });

  test("throws CapabilityNotSupported when adapter has supportsListTemplates false", async () => {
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

    await expect(
      emailCore.listTemplates({ apiKey: "sk_test" }),
    ).rejects.toThrow(CapabilityNotSupported);
  });

  test("throws CapabilityNotSupported when supportsListTemplates is true but listTemplates is absent", async () => {
    const adapter = createMockAdapter({
      capabilities: {
        supportsTemplates: false,
        supportsTemplateSend: false,
        supportsHtmlSend: true,
        supportsWebhookVerification: false,
        supportsApiKeyManagement: false,
        supportsListTemplates: true,
      },
    });
    registerAdapter(adapter);

    await expect(
      emailCore.listTemplates({ apiKey: "sk_test" }),
    ).rejects.toThrow(CapabilityNotSupported);
  });

  test("throws when no adapter registered", async () => {
    await expect(
      emailCore.listTemplates({ apiKey: "sk_test" }),
    ).rejects.toThrow(/No adapter registered/);
  });
});
