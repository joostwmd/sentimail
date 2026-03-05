import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { SentimailClient } from "../index.js";

const validOptions = {
  gatewayUrl: "https://sentimail.example.com",
  secret: "sk_test_secret",
  provider: "resend" as const,
};

const payload = {
  from: "noreply@example.com",
  to: ["user@example.com"],
  subject: "Test",
  html: "<p>Hello</p>",
};

describe("SentimailClient.send", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string, init?: RequestInit) => {
        return Promise.resolve(new Response("", { status: 200 }));
      }),
    );
  });

  afterEach(() => {
    vi.stubGlobal("fetch", originalFetch);
    vi.restoreAllMocks();
  });

  test("successful send returns SendResult with ok true", async () => {
    const fetchMock = vi.mocked(globalThis.fetch);
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({ ok: true, providerMessageId: "msg_123" }),
        {
          status: 200,
          headers: { "content-type": "application/json" },
        },
      ),
    );

    const client = new SentimailClient(validOptions);
    const result = await client.send(payload);

    expect(result).toEqual({ ok: true, providerMessageId: "msg_123" });
    expect(fetchMock).toHaveBeenCalledWith(
      "https://sentimail.example.com/trpc/sendMail.resend",
      expect.objectContaining({
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer sk_test_secret",
        },
        body: JSON.stringify(payload),
      }),
    );
  });

  test("unwraps tRPC response format { result: { data } }", async () => {
    const fetchMock = vi.mocked(globalThis.fetch);
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({
          result: { data: { ok: true, providerMessageId: "msg_456" } },
        }),
        {
          status: 200,
          headers: { "content-type": "application/json" },
        },
      ),
    );

    const client = new SentimailClient(validOptions);
    const result = await client.send(payload);

    expect(result).toEqual({ ok: true, providerMessageId: "msg_456" });
  });

  test("401 auth failure returns SendResult with ok false", async () => {
    const fetchMock = vi.mocked(globalThis.fetch);
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ ok: false, error: "Unauthorized" }), {
        status: 401,
        headers: { "content-type": "application/json" },
      }),
    );

    const client = new SentimailClient(validOptions);
    const result = await client.send(payload);

    expect(result).toEqual({
      ok: false,
      error: "Unauthorized",
      statusCode: 401,
    });
  });

  test("429 rate limit returns SendResult with ok false", async () => {
    const fetchMock = vi.mocked(globalThis.fetch);
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({ ok: false, error: "Rate limit exceeded" }),
        {
          status: 429,
          headers: { "content-type": "application/json" },
        },
      ),
    );

    const client = new SentimailClient(validOptions);
    const result = await client.send(payload);

    expect(result).toEqual({
      ok: false,
      error: "Rate limit exceeded",
      statusCode: 429,
    });
  });

  test("502 server error returns SendResult with ok false", async () => {
    const fetchMock = vi.mocked(globalThis.fetch);
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({ ok: false, error: "Bad Gateway" }),
        {
          status: 502,
          headers: { "content-type": "application/json" },
        },
      ),
    );

    const client = new SentimailClient(validOptions);
    const result = await client.send(payload);

    expect(result).toEqual({
      ok: false,
      error: "Bad Gateway",
      statusCode: 502,
    });
  });

  test("non-JSON error response still returns SendResult", async () => {
    const fetchMock = vi.mocked(globalThis.fetch);
    fetchMock.mockResolvedValue(
      new Response("Internal Server Error", {
        status: 500,
        headers: { "content-type": "text/plain" },
      }),
    );

    const client = new SentimailClient(validOptions);
    const result = await client.send(payload);

    expect(result.ok).toBe(false);
    expect(result.statusCode).toBe(500);
    expect(result.error).toBe("Internal Server Error");
  });

  test("network error propagates", async () => {
    const fetchMock = vi.mocked(globalThis.fetch);
    fetchMock.mockRejectedValue(new Error("Network failure"));

    const client = new SentimailClient(validOptions);

    await expect(client.send(payload)).rejects.toThrow("Network failure");
  });

  test("payload is sent as JSON body", async () => {
    const fetchMock = vi.mocked(globalThis.fetch);
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    const client = new SentimailClient(validOptions);
    const fullPayload = {
      from: "a@b.com",
      to: ["c@d.com", "e@f.com"],
      subject: "Welcome",
      html: "<h1>Hi</h1>",
      templateId: "tmpl_1",
      templateData: { name: "Alice" },
    };
    await client.send(fullPayload);

    expect(fetchMock).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        body: JSON.stringify(fullPayload),
      }),
    );
  });

  test("strips trailing slash from gatewayUrl", async () => {
    const fetchMock = vi.mocked(globalThis.fetch);
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    const client = new SentimailClient({
      ...validOptions,
      gatewayUrl: "https://sentimail.example.com/",
    });
    await client.send(payload);

    expect(fetchMock).toHaveBeenCalledWith(
      "https://sentimail.example.com/trpc/sendMail.resend",
      expect.any(Object),
    );
  });
});
