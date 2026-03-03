import {
  ApiKeyDeleteError,
  ProviderAuthError,
  ProviderRateLimitError,
  ProviderServerError,
  WebhookVerificationError,
} from "@sentimail/shared-types";
import { createHmac } from "node:crypto";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";

import { resendAdapter } from "../resend-adapter.js";

const RESEND_BASE = "https://api.resend.com";
const API_KEY = "re_test_xxx";
// Svix expects base64 after whsec_; "dGVzdFNlY3JldA==" = base64("testSecret")
const WEBHOOK_SECRET = "whsec_dGVzdFNlY3JldA==";

const server = setupServer();

beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function createValidSvixSignature(
  payload: string,
  secret: string
): { "svix-id": string; "svix-timestamp": string; "svix-signature": string } {
  const id = "msg_test123";
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const secretBytes = Buffer.from(secret.replace("whsec_", ""), "base64");
  const signedContent = `${id}.${timestamp}.${payload}`;
  const signature = createHmac("sha256", secretBytes)
    .update(signedContent)
    .digest("base64");
  return {
    "svix-id": id,
    "svix-timestamp": timestamp,
    "svix-signature": `v1,${signature}`,
  };
}

describe("resendAdapter.send", () => {
  test("happy path: returns SendResult with ok true and providerMessageId", async () => {
    server.use(
      http.post(`${RESEND_BASE}/emails`, () => {
        return HttpResponse.json({ id: "msg_123" }, { status: 200 });
      })
    );

    const result = await resendAdapter.send(
      {
        from: "sender@example.com",
        to: ["recipient@example.com"],
        subject: "Test",
        text: "Hello",
      },
      { apiKey: API_KEY }
    );

    expect(result).toEqual({ ok: true, providerMessageId: "msg_123" });
  });

  test("401 response throws ProviderAuthError", async () => {
    server.use(
      http.post(`${RESEND_BASE}/emails`, () => {
        return HttpResponse.json(
          { message: "Invalid API key", statusCode: 401 },
          { status: 401 }
        );
      })
    );

    await expect(
      resendAdapter.send(
        {
          from: "sender@example.com",
          to: ["recipient@example.com"],
          subject: "Test",
          text: "Hello",
        },
        { apiKey: API_KEY }
      )
    ).rejects.toThrow(ProviderAuthError);
  });

  test("429 response throws ProviderRateLimitError", async () => {
    server.use(
      http.post(`${RESEND_BASE}/emails`, () => {
        return HttpResponse.json(
          { message: "Rate limit exceeded", statusCode: 429 },
          { status: 429 }
        );
      })
    );

    await expect(
      resendAdapter.send(
        {
          from: "sender@example.com",
          to: ["recipient@example.com"],
          subject: "Test",
          text: "Hello",
        },
        { apiKey: API_KEY }
      )
    ).rejects.toThrow(ProviderRateLimitError);
  });

  test("500 response throws ProviderServerError", async () => {
    server.use(
      http.post(`${RESEND_BASE}/emails`, () => {
        return HttpResponse.json(
          { message: "Internal server error", statusCode: 500 },
          { status: 500 }
        );
      })
    );

    await expect(
      resendAdapter.send(
        {
          from: "sender@example.com",
          to: ["recipient@example.com"],
          subject: "Test",
          text: "Hello",
        },
        { apiKey: API_KEY }
      )
    ).rejects.toThrow(ProviderServerError);
  });
});

describe("resendAdapter.verifyAndNormalizeWebhook", () => {
  test("valid svix signature returns NormalizedWebhookEvent with correct shape", async () => {
    const rawPayload = JSON.stringify({
      type: "email.sent",
      created_at: "2025-03-03T12:00:00.000Z",
      data: {
        email_id: "em_abc123",
        from: "noreply@example.com",
        to: ["user@example.com"],
        subject: "Welcome",
      },
    });

    const headers = createValidSvixSignature(rawPayload, WEBHOOK_SECRET);

    const result = await resendAdapter.verifyAndNormalizeWebhook(
      rawPayload,
      headers,
      WEBHOOK_SECRET
    );

    expect(result).toMatchObject({
      type: "email.sent",
      provider: "resend",
      timestamp: "2025-03-03T12:00:00.000Z",
      payload: {
        emailId: "em_abc123",
        from: "noreply@example.com",
        to: ["user@example.com"],
        subject: "Welcome",
      },
    });
    expect(result.providerEventId).toBeDefined();
    expect(result.raw).toBeDefined();
  });

  test("invalid signature throws WebhookVerificationError", async () => {
    const rawPayload =
      '{"type":"email.sent","created_at":"2025-03-03T12:00:00.000Z"}';

    await expect(
      resendAdapter.verifyAndNormalizeWebhook(
        rawPayload,
        {
          "svix-id": "msg_1",
          "svix-timestamp": "1709452800",
          "svix-signature": "v1,YIWlaFMnkDpk+f2uq+LQjjBJWMQ=",
        },
        WEBHOOK_SECRET
      )
    ).rejects.toThrow(WebhookVerificationError);
  });
});

describe("resendAdapter.listTemplates", () => {
  test("happy path: returns NormalizedTemplate[] with correct shape", async () => {
    server.use(
      http.get(`${RESEND_BASE}/templates`, () => {
        return HttpResponse.json({
          data: [
            {
              id: "tmpl_1",
              name: "Welcome",
              alias: "welcome",
              created_at: "2025-03-03T12:00:00.000Z",
            },
          ],
          has_more: false,
        });
      })
    );

    const result = await resendAdapter.listTemplates({ apiKey: API_KEY });

    expect(result).toEqual([
      {
        providerTemplateId: "tmpl_1",
        name: "Welcome",
        alias: "welcome",
        createdAt: "2025-03-03T12:00:00.000Z",
      },
    ]);
  });

  test("pagination: fetches multiple pages and flattens results", async () => {
    let callCount = 0;
    server.use(
      http.get(`${RESEND_BASE}/templates`, ({ request }) => {
        const url = new URL(request.url);
        const after = url.searchParams.get("after");

        if (!after) {
          callCount++;
          return HttpResponse.json({
            data: [
              {
                id: "tmpl_1",
                name: "First",
                created_at: "2025-03-03T10:00:00.000Z",
              },
            ],
            has_more: true,
          });
        }

        if (after === "tmpl_1") {
          callCount++;
          return HttpResponse.json({
            data: [
              {
                id: "tmpl_2",
                name: "Second",
                created_at: "2025-03-03T11:00:00.000Z",
              },
            ],
            has_more: false,
          });
        }

        return HttpResponse.json({ data: [], has_more: false });
      })
    );

    const result = await resendAdapter.listTemplates({ apiKey: API_KEY });

    expect(callCount).toBe(2);
    expect(result).toHaveLength(2);
    expect(result[0]).toMatchObject({
      providerTemplateId: "tmpl_1",
      name: "First",
    });
    expect(result[1]).toMatchObject({
      providerTemplateId: "tmpl_2",
      name: "Second",
    });
  });
});

describe("resendAdapter.createApiKey", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv, RESEND_API_KEY: API_KEY };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  test("happy path: returns { id, secret }", async () => {
    server.use(
      http.post(`${RESEND_BASE}/api-keys`, () => {
        return HttpResponse.json(
          { id: "key_abc123", token: "re_live_secret_xyz" },
          { status: 200 }
        );
      })
    );

    const result = await resendAdapter.createApiKey("My Key", "sending_access");

    expect(result).toEqual({
      id: "key_abc123",
      secret: "re_live_secret_xyz",
    });
  });
});

describe("resendAdapter.deleteApiKey", () => {
  test("happy path: resolves on 200", async () => {
    server.use(
      http.delete(`${RESEND_BASE}/api-keys/:keyId`, ({ params }) => {
        expect(params.keyId).toBe("key_123");
        return HttpResponse.json({}, { status: 200 });
      })
    );

    await expect(
      resendAdapter.deleteApiKey("key_123", { apiKey: API_KEY })
    ).resolves.toBeUndefined();
  });

  test("404 or error response throws ApiKeyDeleteError", async () => {
    server.use(
      http.delete(`${RESEND_BASE}/api-keys/key_notfound`, () => {
        return HttpResponse.json(
          { message: "API key not found", statusCode: 404 },
          { status: 404 }
        );
      })
    );

    await expect(
      resendAdapter.deleteApiKey("key_notfound", { apiKey: API_KEY })
    ).rejects.toThrow(ApiKeyDeleteError);
  });
});
