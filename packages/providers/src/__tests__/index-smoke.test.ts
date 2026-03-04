import { describe, expect, test } from "vitest";

import * as publicApi from "../index.js";

describe("@sentimail/providers public API (smoke)", () => {
  test("exports getAdapter and getSupportedProviders", () => {
    expect(typeof publicApi.getAdapter).toBe("function");
    expect(typeof publicApi.getSupportedProviders).toBe("function");
  });

  test("exports all dispatch functions", () => {
    expect(typeof publicApi.sendEmail).toBe("function");
    expect(typeof publicApi.verifyWebhook).toBe("function");
    expect(typeof publicApi.listTemplates).toBe("function");
    expect(typeof publicApi.createApiKey).toBe("function");
    expect(typeof publicApi.deleteApiKey).toBe("function");
  });

  test("exports error classes", () => {
    expect(publicApi.CapabilityNotSupported).toBeDefined();
    expect(publicApi.ProviderAuthError).toBeDefined();
    expect(publicApi.ProviderRateLimitError).toBeDefined();
    expect(publicApi.ProviderServerError).toBeDefined();
    expect(publicApi.WebhookVerificationError).toBeDefined();
    expect(publicApi.ApiKeyDeleteError).toBeDefined();
  });

  test("getAdapter('resend') returns a valid adapter", () => {
    const adapter = publicApi.getAdapter("resend");
    expect(adapter.id).toBe("resend");
    expect(adapter.capabilities).toBeDefined();
    expect(typeof adapter.send).toBe("function");
  });
});
