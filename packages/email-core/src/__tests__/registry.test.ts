import { afterEach, describe, expect, test } from "vitest";

import type { ProviderAdapter } from "@sentimail/shared-types";

import {
  clearRegistryForTesting,
  getAdapter,
  listAdapters,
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
    send: async () => ({ success: true }),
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

describe("adapter registry", () => {
  afterEach(() => {
    clearRegistryForTesting();
  });

  test("registerAdapter stores adapter; getAdapter returns it", () => {
    const adapter = createMockAdapter("resend");
    registerAdapter(adapter);
    expect(getAdapter("resend")).toBe(adapter);
  });

  test("getAdapter with unknown provider throws Error", () => {
    expect(() => getAdapter("unknown")).toThrow(Error);
    expect(() => getAdapter("unknown")).toThrow(
      /No adapter registered for provider: unknown/,
    );
  });

  test("listAdapters returns all registered adapters", () => {
    const a = createMockAdapter("a");
    const b = createMockAdapter("b");
    registerAdapter(a);
    registerAdapter(b);
    const list = listAdapters();
    expect(list).toHaveLength(2);
    expect(list).toContain(a);
    expect(list).toContain(b);
  });

  test("registering same id twice overwrites (last wins)", () => {
    const first = createMockAdapter("resend");
    const second = createMockAdapter("resend");
    registerAdapter(first);
    registerAdapter(second);
    expect(getAdapter("resend")).toBe(second);
  });
});
