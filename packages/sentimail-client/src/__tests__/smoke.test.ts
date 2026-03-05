import { describe, expect, test } from "vitest";

import {
  type EmailPayload,
  type SendResult,
  type SentimailClientOptions,
  type SupportedProvider,
  SentimailClient,
} from "../index.js";

const validOptions: SentimailClientOptions = {
  gatewayUrl: "https://sentimail.example.com",
  secret: "sk_test_secret",
  provider: "resend",
};

describe("@sentimail/client (smoke)", () => {
  test("SentimailClient instantiates with required options", () => {
    const client = new SentimailClient(validOptions);
    expect(client).toBeInstanceOf(SentimailClient);
  });

  test("SentimailClient throws when gatewayUrl is missing", () => {
    expect(
      () =>
        new SentimailClient({
          ...validOptions,
          gatewayUrl: "",
        }),
    ).toThrow(/gatewayUrl is required/);
  });

  test("SentimailClient throws when secret is missing", () => {
    expect(
      () =>
        new SentimailClient({
          ...validOptions,
          secret: "",
        }),
    ).toThrow(/secret is required/);
  });

  test("SentimailClient throws when provider is missing", () => {
    expect(
      () =>
        new SentimailClient({
          ...validOptions,
          provider: "" as SupportedProvider,
        }),
    ).toThrow(/provider is required/);
  });

  test("type re-exports are importable", () => {
    const _payload: EmailPayload = { from: "a@b.com", to: ["c@d.com"] };
    const _result: SendResult = { ok: true };
    const _provider: SupportedProvider = "resend";
    expect(true).toBe(true); // type-check only — no runtime assertion
  });
});
