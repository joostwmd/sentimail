import { describe, expect, test } from "vitest";

import {
  type EmailPayload,
  type SendResult,
  type SentimailClientOptions,
  SentimailClient,
} from "../index.js";

describe("@sentimail/client (smoke)", () => {
  test("SentimailClient instantiates without options", () => {
    const client = new SentimailClient();
    expect(client).toBeInstanceOf(SentimailClient);
  });

  test("SentimailClient instantiates with empty options", () => {
    const client = new SentimailClient({});
    expect(client).toBeInstanceOf(SentimailClient);
  });

  test("SentimailClient instantiates with SentimailClientOptions", () => {
    const options: SentimailClientOptions = { apiKey: "test" };
    const client = new SentimailClient(options);
    expect(client).toBeInstanceOf(SentimailClient);
  });

  test("type re-exports are importable", () => {
    const _payload: EmailPayload = { from: "a@b.com", to: ["c@d.com"] };
    const _result: SendResult = { ok: true };
    expect(true).toBe(true); // type-check only — no runtime assertion
  });
});
