import {
  CapabilityNotSupported,
} from "@sentimail/shared-types";
import { describe, expect, test, vi } from "vitest";

import { sendEmail, verifyWebhook, listTemplates } from "../dispatch.js";
import * as router from "../router.js";

function createMockAdapter(overrides: Record<string, unknown> = {}) {
  return {
    id: "mock",
    capabilities: {
      supportsTemplates: false,
      supportsTemplateSend: false,
      supportsHtmlSend: true,
      supportsWebhookVerification: true,
      supportsApiKeyManagement: false,
      supportsListTemplates: false,
    },
    send: vi.fn().mockResolvedValue({ ok: true, providerMessageId: "msg_1" }),
    verifyAndNormalizeWebhook: vi.fn().mockResolvedValue({
      type: "email.sent",
      provider: "mock",
      providerEventId: "evt_1",
      timestamp: new Date().toISOString(),
      payload: {},
      raw: {},
    }),
    ...overrides,
  };
}

describe("sendEmail", () => {
  test("delegates to adapter via router", async () => {
    const mock = createMockAdapter();
    vi.spyOn(router, "getAdapter").mockReturnValue(mock as never);

    const result = await sendEmail({
      provider: "mock",
      payload: {
        from: "a@b.com",
        to: ["c@d.com"],
        html: "<p>Hi</p>",
      },
      apiKey: "sk_test",
    });

    expect(result).toEqual({ ok: true, providerMessageId: "msg_1" });
    expect(mock.send).toHaveBeenCalledWith(
      { from: "a@b.com", to: ["c@d.com"], html: "<p>Hi</p>" },
      { apiKey: "sk_test" },
    );
  });

  test("throws CapabilityNotSupported for html when adapter lacks supportsHtmlSend", async () => {
    const mock = createMockAdapter({
      capabilities: {
        supportsTemplates: false,
        supportsTemplateSend: false,
        supportsHtmlSend: false,
        supportsWebhookVerification: false,
        supportsApiKeyManagement: false,
        supportsListTemplates: false,
      },
    });
    vi.spyOn(router, "getAdapter").mockReturnValue(mock as never);

    await expect(
      sendEmail({
        provider: "mock",
        payload: { from: "a@b.com", to: ["c@d.com"], html: "<p>Hi</p>" },
        apiKey: "sk",
      }),
    ).rejects.toThrow(CapabilityNotSupported);
  });

  test("throws CapabilityNotSupported for templateId when adapter lacks supportsTemplateSend", async () => {
    const mock = createMockAdapter({
      capabilities: {
        supportsTemplates: false,
        supportsTemplateSend: false,
        supportsHtmlSend: true,
        supportsWebhookVerification: false,
        supportsApiKeyManagement: false,
        supportsListTemplates: false,
      },
    });
    vi.spyOn(router, "getAdapter").mockReturnValue(mock as never);

    await expect(
      sendEmail({
        provider: "mock",
        payload: { from: "a@b.com", to: ["c@d.com"], templateId: "tmpl_1" },
        apiKey: "sk",
      }),
    ).rejects.toThrow(CapabilityNotSupported);
  });

  test("text-only payload succeeds when adapter lacks supportsHtmlSend", async () => {
    const mock = createMockAdapter({
      capabilities: {
        supportsTemplates: false,
        supportsTemplateSend: false,
        supportsHtmlSend: false,
        supportsWebhookVerification: false,
        supportsApiKeyManagement: false,
        supportsListTemplates: false,
      },
    });
    vi.spyOn(router, "getAdapter").mockReturnValue(mock as never);

    const result = await sendEmail({
      provider: "mock",
      payload: { from: "a@b.com", to: ["c@d.com"], text: "Plain" },
      apiKey: "sk",
    });

    expect(result.ok).toBe(true);
  });

  test("throws for unknown provider (delegates to router)", async () => {
    vi.restoreAllMocks();
    await expect(
      sendEmail({
        provider: "nonexistent",
        payload: { from: "a@b.com", to: ["c@d.com"] },
        apiKey: "sk",
      }),
    ).rejects.toThrow(/Unknown provider/);
  });
});

describe("verifyWebhook", () => {
  test("delegates to adapter", async () => {
    const mock = createMockAdapter();
    vi.spyOn(router, "getAdapter").mockReturnValue(mock as never);

    const result = await verifyWebhook({
      provider: "mock",
      rawBody: "raw-body",
      headers: { "svix-signature": "sig" },
      webhookSecret: "whsec",
    });

    expect(result.type).toBe("email.sent");
    expect(mock.verifyAndNormalizeWebhook).toHaveBeenCalledWith("raw-body", { "svix-signature": "sig" }, "whsec");
  });

  test("throws CapabilityNotSupported when adapter lacks supportsWebhookVerification", async () => {
    const mock = createMockAdapter({
      capabilities: {
        supportsTemplates: false,
        supportsTemplateSend: false,
        supportsHtmlSend: true,
        supportsWebhookVerification: false,
        supportsApiKeyManagement: false,
        supportsListTemplates: false,
      },
    });
    vi.spyOn(router, "getAdapter").mockReturnValue(mock as never);

    await expect(
      verifyWebhook({
        provider: "mock",
        rawBody: "body",
        headers: {},
        webhookSecret: "secret",
      }),
    ).rejects.toThrow(CapabilityNotSupported);
  });
});

describe("listTemplates", () => {
  test("throws CapabilityNotSupported when adapter lacks supportsListTemplates", async () => {
    const mock = createMockAdapter();
    vi.spyOn(router, "getAdapter").mockReturnValue(mock as never);

    await expect(
      listTemplates({ provider: "mock", apiKey: "sk" }),
    ).rejects.toThrow(CapabilityNotSupported);
  });

  test("delegates when adapter supports and implements listTemplates", async () => {
    const templates = [{ providerTemplateId: "t1", name: "Welcome", createdAt: "2025-01-01" }];
    const mock = createMockAdapter({
      capabilities: {
        supportsTemplates: false,
        supportsTemplateSend: false,
        supportsHtmlSend: true,
        supportsWebhookVerification: false,
        supportsApiKeyManagement: false,
        supportsListTemplates: true,
      },
      listTemplates: vi.fn().mockResolvedValue(templates),
    });
    vi.spyOn(router, "getAdapter").mockReturnValue(mock as never);

    const result = await listTemplates({ provider: "mock", apiKey: "sk" });
    expect(result).toEqual(templates);
  });
});
