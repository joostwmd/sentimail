import { afterEach, describe, expect, test } from "vitest";

import type { ProviderAdapter } from "@sentimail/shared-types";

import {
  clearRegistryForTesting,
  getAdapter,
  registerAdapter,
} from "../registry.js";

function createMockAdapter(id: string): ProviderAdapter {
  return {
    id,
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
      provider: id,
      providerEventId: "evt_1",
      timestamp: new Date().toISOString(),
      payload: {},
      raw: {},
    }),
  };
}

describe("adapter registry (single adapter per deployment)", () => {
  afterEach(() => {
    clearRegistryForTesting();
  });

  test("registerAdapter stores adapter; getAdapter returns it", () => {
    const resendAdapter = createMockAdapter("resend");
    registerAdapter(resendAdapter);
    expect(getAdapter()).toBe(resendAdapter);
  });

  test("getAdapter with no adapter registered throws Error", () => {
    expect(() => getAdapter()).toThrow(Error);
    expect(() => getAdapter()).toThrow(
      /No adapter registered\. Configure one adapter at deployment startup\./,
    );
  });

  test("registering a second adapter overwrites the first (last wins)", () => {
    const first = createMockAdapter("resend");
    const second = createMockAdapter("sendgrid");
    registerAdapter(first);
    registerAdapter(second);
    expect(getAdapter()).toBe(second);
  });
});
