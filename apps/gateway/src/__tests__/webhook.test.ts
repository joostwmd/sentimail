import { beforeEach, describe, expect, test, vi } from "vitest";

const { mockSelect } = vi.hoisted(() => ({
  mockSelect: vi.fn(),
}));

vi.mock("@sentimail/db", () => ({
  db: {
    select: mockSelect,
    from: vi.fn(),
    limit: vi.fn(),
  },
}));

import { app } from "../app.js";

vi.mock("@sentimail/env/gateway", () => ({
  env: {
    RESEND_WEBHOOK_SECRET: "whsec_test",
  },
}));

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

function mockDbWithOrg() {
  mockSelect.mockReturnValue({
    from: vi.fn().mockReturnValue({
      limit: vi.fn().mockResolvedValue([{ id: "org_1" }]),
    }),
  } as never);
}

function mockDbNoOrg() {
  mockSelect.mockReturnValue({
    from: vi.fn().mockReturnValue({
      limit: vi.fn().mockResolvedValue([]),
    }),
  } as never);
}

beforeEach(() => {
  vi.clearAllMocks();
  mockDbWithOrg();
});

describe("POST /wh/:provider", () => {
  test("valid signature → 200", async () => {
    verifyWebhookMock.mockResolvedValue({
      type: "email.received",
      provider: "resend",
      providerEventId: "evt_1",
      timestamp: "2026-01-01T00:00:00Z",
      payload: {},
      raw: {},
    });

    const res = await app.request("/wh/resend", {
      method: "POST",
      body: '{"type":"email.received"}',
      headers: { "content-type": "application/json" },
    });

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(verifyWebhookMock).toHaveBeenCalledWith(
      expect.objectContaining({
        provider: "resend",
        rawBody: '{"type":"email.received"}',
        webhookSecret: "whsec_test",
      })
    );
  });

  test("invalid signature (WebhookVerificationError) → 400", async () => {
    verifyWebhookMock.mockRejectedValue(
      new WebhookVerificationError("Invalid signature")
    );

    const res = await app.request("/wh/resend", {
      method: "POST",
      body: "tampered",
      headers: {},
    });

    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "Invalid signature" });
  });

  test("CapabilityNotSupported → 400", async () => {
    verifyWebhookMock.mockRejectedValue(
      new CapabilityNotSupported("Provider does not support webhooks")
    );

    const res = await app.request("/wh/resend", {
      method: "POST",
      body: "{}",
      headers: {},
    });

    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      error: "Provider does not support webhooks",
    });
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
    const res = await app.request("/wh/unknown-provider", {
      method: "POST",
      body: "{}",
      headers: {},
    });

    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "Webhook not configured" });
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
      headers: {},
    });

    expect(verifyWebhookMock).toHaveBeenCalledWith(
      expect.objectContaining({
        rawBody: rawPayload,
      })
    );
  });
});
