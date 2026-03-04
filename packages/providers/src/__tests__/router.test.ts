import { describe, expect, test } from "vitest";

import { getAdapter, getSupportedProviders } from "../router.js";

describe("provider router", () => {
  test("getAdapter('resend') returns the resend adapter", () => {
    const adapter = getAdapter("resend");
    expect(adapter.id).toBe("resend");
  });

  test("getAdapter throws for unknown provider", () => {
    expect(() => getAdapter("nonexistent")).toThrow(/Unknown provider: "nonexistent"/);
  });

  test("error message lists supported providers", () => {
    expect(() => getAdapter("foo")).toThrow(/Supported providers: resend/);
  });

  test("getSupportedProviders returns all registered provider names", () => {
    const providers = getSupportedProviders();
    expect(providers).toContain("resend");
    expect(providers.length).toBeGreaterThanOrEqual(1);
  });
});
