import { describe, expect, test } from "vitest";

import * as publicApi from "../index.js";
import {
  emailCore,
  registerAdapter,
  type EmailPayload,
  type NormalizedWebhookEvent,
  type NormalizedTemplate,
  type ProviderAdapter,
  type SendResult,
} from "../index.js";

describe("index.ts public API (smoke)", () => {
  test("getAdapter is NOT exported (internal only)", () => {
    expect(publicApi).not.toHaveProperty("getAdapter");
  });
  test("import { registerAdapter, emailCore } resolves", () => {
    expect(typeof registerAdapter).toBe("function");
    expect(emailCore).toBeDefined();
  });

  test("emailCore has all five methods", () => {
    expect(typeof emailCore.sendEmail).toBe("function");
    expect(typeof emailCore.verifyAndNormalizeWebhook).toBe("function");
    expect(typeof emailCore.listTemplates).toBe("function");
    expect(typeof emailCore.createApiKey).toBe("function");
    expect(typeof emailCore.deleteApiKey).toBe("function");
  });

  test("registerAdapter accepts ProviderAdapter", () => {
    const adapter: ProviderAdapter = {
      id: "test",
      capabilities: {
        supportsTemplates: false,
        supportsTemplateSend: false,
        supportsHtmlSend: true,
        supportsWebhookVerification: false,
        supportsApiKeyManagement: false,
        supportsListTemplates: false,
      },
      send: async () => ({ success: true, ok: true }),
      verifyAndNormalizeWebhook: async () =>
        ({} as NormalizedWebhookEvent),
    };
    expect(() => registerAdapter(adapter)).not.toThrow();
  });

  test("type re-exports are importable", () => {
    const _payload: EmailPayload = { from: "a@b.com", to: ["c@d.com"] };
    const _result: SendResult = { ok: true };
    const _template: NormalizedTemplate = {
      id: "tpl_1",
      name: "Test",
      provider: "resend",
    };
    expect(true).toBe(true); // type-check only — no runtime assertion
  });
});
