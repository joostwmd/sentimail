import { beforeEach, describe, expect, test, vi } from "vitest";

const { mockSelect, mockInsert, mockValues, mockGet } = vi.hoisted(() => {
  const valuesFn = vi.fn().mockResolvedValue(undefined);
  const getFn = vi.fn().mockResolvedValue("whsec_test");
  return {
    mockSelect: vi.fn(),
    mockInsert: vi.fn().mockReturnValue({ values: valuesFn }),
    mockValues: valuesFn,
    mockGet: getFn,
  };
});

vi.mock("@sentimail/db", () => ({
  db: {
    select: mockSelect,
    from: vi.fn(),
    limit: vi.fn(),
    insert: mockInsert,
  },
}));

vi.mock("@sentimail/vault", () => ({
  secretStore: {
    get: mockGet,
  },
  createSecretStore: vi.fn(),
}));

import { app } from "../app.js";

vi.mock("@sentimail/providers", async () => {
  const actual = await vi.importActual<typeof import("@sentimail/providers")>(
    "@sentimail/providers"
  );
  return {
    ...actual,
    verifyWebhook: vi.fn(),
  };
});

import * as providers from "@sentimail/providers";
import {
  CapabilityNotSupported,
  WebhookVerificationError,
} from "@sentimail/shared-types";

const verifyWebhookMock = vi.mocked(providers.verifyWebhook);

/** Minimal Svix headers required to pass early validation (actual verification is mocked) */
const SVIX_HEADERS = {
  "svix-signature": "v1,test",
  "svix-id": "msg_1",
  "svix-timestamp": "1709452800",
};

function mockDbWithOrg() {
  mockSelect.mockReturnValue({
    from: vi.fn().mockReturnValue({
      limit: vi.fn().mockResolvedValue([{ id: "org_1" }]),
      where: vi.fn().mockReturnValue({
        limit: vi.fn().mockResolvedValue([
          { webhookSecretRef: "secret/data/resend-webhook" },
        ]),
      }),
    }),
  } as never);
}

function mockDbNoOrg() {
  mockSelect.mockReturnValue({
    from: vi.fn().mockReturnValue({
      limit: vi.fn().mockResolvedValue([]),
      where: vi.fn().mockReturnValue({
        limit: vi.fn().mockResolvedValue([]),
      }),
    }),
  } as never);
}

function mockDbNoProviderConfig() {
  mockSelect.mockReturnValue({
    from: vi.fn().mockReturnValue({
      limit: vi.fn().mockResolvedValue([{ id: "org_1" }]),
      where: vi.fn().mockReturnValue({
        limit: vi.fn().mockResolvedValue([]),
      }),
    }),
  } as never);
}

beforeEach(() => {
  vi.clearAllMocks();
  mockDbWithOrg();
  mockValues.mockResolvedValue(undefined);
});

describe("POST /wh/:provider", () => {
  test("valid signature → 200 and inserts into webhook_events", async () => {
    const normalizedPayload = { emailId: "em_123", from: "a@b.com" };
    verifyWebhookMock.mockResolvedValue({
      type: "email.received",
      provider: "resend",
      providerEventId: "evt_1",
      timestamp: "2026-01-01T00:00:00Z",
      payload: normalizedPayload,
      raw: {},
    });

    const rawBody = '{"type":"email.received","data":{"email_id":"em_123"}}';
    const res = await app.request("/wh/resend", {
      method: "POST",
      body: rawBody,
      headers: { "content-type": "application/json", ...SVIX_HEADERS },
    });

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(verifyWebhookMock).toHaveBeenCalledWith(
      expect.objectContaining({
        provider: "resend",
        rawBody,
        webhookSecret: "whsec_test",
      })
    );

    expect(mockInsert).toHaveBeenCalledTimes(1);
    expect(mockValues).toHaveBeenCalledTimes(1);
    const insertedRow = mockValues.mock.calls[0]?.[0];
    expect(insertedRow).toBeDefined();
    expect(insertedRow).toMatchObject({
      orgId: "org_1",
      provider: "resend",
      eventType: "email.received",
      providerEventId: "evt_1",
      normalizedPayload,
      analysisResult: null,
      rawPayload: JSON.parse(rawBody),
    });
    expect(insertedRow!.rawHeaders).toBeDefined();
    expect(typeof insertedRow!.rawHeaders).toBe("object");
    expect(insertedRow!.receivedAt).toBeInstanceOf(Date);
  });

  test("invalid signature (WebhookVerificationError) → 400, does not insert", async () => {
    verifyWebhookMock.mockRejectedValue(
      new WebhookVerificationError("Invalid signature")
    );

    const res = await app.request("/wh/resend", {
      method: "POST",
      body: "tampered",
      headers: SVIX_HEADERS,
    });

    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "Invalid signature" });
    expect(mockInsert).not.toHaveBeenCalled();
  });

  test("CapabilityNotSupported → 400, does not insert", async () => {
    verifyWebhookMock.mockRejectedValue(
      new CapabilityNotSupported("Provider does not support webhooks")
    );

    const res = await app.request("/wh/resend", {
      method: "POST",
      body: "{}",
      headers: SVIX_HEADERS,
    });

    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      error: "Provider does not support webhooks",
    });
    expect(mockInsert).not.toHaveBeenCalled();
  });

  test("no org in DB → 400", async () => {
    mockDbNoOrg();

    const res = await app.request("/wh/resend", {
      method: "POST",
      body: "{}",
      headers: {},
    });

    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "No organization configured" });
    expect(verifyWebhookMock).not.toHaveBeenCalled();
  });

  test("no webhook secret (unsupported provider) → 400", async () => {
    mockDbNoProviderConfig();

    const res = await app.request("/wh/unknown-provider", {
      method: "POST",
      body: "{}",
      headers: {},
    });

    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      error: "Webhook not configured for provider",
    });
    expect(verifyWebhookMock).not.toHaveBeenCalled();
  });

  test("missing Svix headers → 400 with debug hint", async () => {
    const res = await app.request("/wh/resend", {
      method: "POST",
      body: "{}",
      headers: { "content-type": "application/json" },
    });

    expect(res.status).toBe(400);
    const json = await res.json();
    expect((json as { error: string }).error).toBe("Invalid signature");
    expect((json as { debug: string }).debug).toContain("svix-signature");
    expect(verifyWebhookMock).not.toHaveBeenCalled();
  });

  test("raw body passed to verifyWebhook unchanged", async () => {
    const rawPayload = '{"nested":{"deep":true},"array":[1,2]}';
    verifyWebhookMock.mockResolvedValue({
      type: "email.received",
      provider: "resend",
      providerEventId: "evt_1",
      timestamp: "2026-01-01T00:00:00Z",
      payload: {},
      raw: {},
    });

    await app.request("/wh/resend", {
      method: "POST",
      body: rawPayload,
      headers: SVIX_HEADERS,
    });

    expect(verifyWebhookMock).toHaveBeenCalledWith(
      expect.objectContaining({
        rawBody: rawPayload,
      })
    );
  });

  test("insert failure still returns 200", async () => {
    verifyWebhookMock.mockResolvedValue({
      type: "email.received",
      provider: "resend",
      providerEventId: "evt_1",
      timestamp: "2026-01-01T00:00:00Z",
      payload: {},
      raw: {},
    });
    mockValues.mockRejectedValueOnce(new Error("DB connection failed"));

    const res = await app.request("/wh/resend", {
      method: "POST",
      body: "{}",
      headers: SVIX_HEADERS,
    });

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
  });

  test("non-JSON raw body stores { _raw: rawBody } in raw_payload", async () => {
    const rawBody = "not valid json";
    verifyWebhookMock.mockResolvedValue({
      type: "email.received",
      provider: "resend",
      providerEventId: "evt_1",
      timestamp: "2026-01-01T00:00:00Z",
      payload: {},
      raw: {},
    });

    await app.request("/wh/resend", {
      method: "POST",
      body: rawBody,
      headers: SVIX_HEADERS,
    });

    const insertedRow = mockValues.mock.calls[0]?.[0];
    expect(insertedRow).toBeDefined();
    expect(insertedRow!.rawPayload).toEqual({ _raw: rawBody });
  });
});
