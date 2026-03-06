import { beforeEach, describe, expect, test, vi } from "vitest";

import * as providers from "@sentimail/providers";
import {
  CapabilityNotSupported,
  ProviderAuthError,
  ProviderRateLimitError,
  ProviderServerError,
} from "@sentimail/shared-types";
import type { SendResult } from "@sentimail/providers";

import { mapToTRPCError } from "../trpc/middleware/error-mapping.js";
import { t } from "../trpc/index.js";
import { appRouter } from "../trpc/routers/index.js";
import { createContext } from "../trpc/context.js";

const { mockSelect, mockGet } = vi.hoisted(() => {
  const get = vi.fn().mockResolvedValue("re_test-api-key");
  const select = vi.fn().mockReturnValue({
    from: vi.fn().mockReturnValue({
      limit: vi.fn().mockResolvedValue([{ id: "org_1" }]),
      where: vi.fn().mockReturnValue({
        limit: vi.fn().mockResolvedValue([
          { apiKeyRef: "secret/data/resend-api-key" },
        ]),
      }),
    }),
  });
  return { mockSelect: select, mockGet: get };
});

vi.mock("@sentimail/db", () => {
  const values = vi.fn().mockResolvedValue(undefined);
  const insert = vi.fn().mockReturnValue({ values });
  return {
    db: {
      select: mockSelect,
      insert,
    },
  };
});

vi.mock("@sentimail/vault", () => ({
  secretStore: {
    get: mockGet,
  },
  createSecretStore: vi.fn(),
}));

vi.mock("@sentimail/providers", async () => {
  const actual = await vi.importActual<typeof providers>("@sentimail/providers");
  return {
    ...actual,
    sendEmail: vi.fn(),
  };
});

const sendEmailMock = vi.mocked(providers.sendEmail);

describe("mapToTRPCError (direct unit test)", () => {
  test("ProviderAuthError maps to UNAUTHORIZED", () => {
    try {
      mapToTRPCError(new ProviderAuthError("x"));
    } catch (e) {
      expect(e).toMatchObject({
        code: "UNAUTHORIZED",
        message: "Authentication failed",
      });
      return;
    }
    expect.fail("expected mapToTRPCError to throw");
  });
  test("ProviderRateLimitError maps to TOO_MANY_REQUESTS", () => {
    try {
      mapToTRPCError(new ProviderRateLimitError("x"));
    } catch (e) {
      expect(e).toMatchObject({
        code: "TOO_MANY_REQUESTS",
        message: "Rate limit exceeded",
      });
      return;
    }
    expect.fail("expected mapToTRPCError to throw");
  });
  test("CapabilityNotSupported maps to UNPROCESSABLE_CONTENT", () => {
    try {
      mapToTRPCError(new CapabilityNotSupported("x"));
    } catch (e) {
      expect(e).toMatchObject({
        code: "UNPROCESSABLE_CONTENT",
        message: "Request not supported",
      });
      return;
    }
    expect.fail("expected mapToTRPCError to throw");
  });
  test("ProviderServerError maps to BAD_GATEWAY", () => {
    try {
      mapToTRPCError(new ProviderServerError("x"));
    } catch (e) {
      expect(e).toMatchObject({
        code: "BAD_GATEWAY",
        message: "Provider error",
      });
      return;
    }
    expect.fail("expected mapToTRPCError to throw");
  });
  test("unknown error maps to INTERNAL_SERVER_ERROR", () => {
    try {
      mapToTRPCError(new Error("x"));
    } catch (e) {
      expect(e).toMatchObject({
        code: "INTERNAL_SERVER_ERROR",
        message: "Internal error",
      });
      return;
    }
    expect.fail("expected mapToTRPCError to throw");
  });
});

describe("error-mapping middleware (integration)", () => {
  const secret = process.env.GATEWAY_SECRET!;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("ProviderAuthError → UNAUTHORIZED with generic message", async () => {
    sendEmailMock.mockRejectedValue(
      new ProviderAuthError("Resend API key invalid"),
    );

    const createCaller = t.createCallerFactory(appRouter);
    const req = new Request("http://localhost", {
      headers: { Authorization: `Bearer ${secret}` },
    });
    const ctx = await createContext({
      context: { req: { raw: req } } as never,
    });
    const caller = createCaller(ctx);

    const result = caller.sendMail.resend({
      from: "from@example.com",
      to: ["to@example.com"],
    });

    await expect(result).rejects.toMatchObject({
      code: "UNAUTHORIZED",
      message: "Authentication failed",
    });

    const err = await result.catch((e) => e);
    expect(err.message).not.toContain("Resend");
    expect(err.message).not.toContain("API key");
  });

  test("ProviderRateLimitError → TOO_MANY_REQUESTS with generic message", async () => {
    sendEmailMock.mockRejectedValue(
      new ProviderRateLimitError("Too many requests to Resend"),
    );

    const createCaller = t.createCallerFactory(appRouter);
    const req = new Request("http://localhost", {
      headers: { Authorization: `Bearer ${secret}` },
    });
    const ctx = await createContext({
      context: { req: { raw: req } } as never,
    });
    const caller = createCaller(ctx);

    const result = caller.sendMail.resend({
      from: "from@example.com",
      to: ["to@example.com"],
    });

    await expect(result).rejects.toMatchObject({
      code: "TOO_MANY_REQUESTS",
      message: "Rate limit exceeded",
    });

    const err = await result.catch((e) => e);
    expect(err.message).not.toContain("Resend");
  });

  test("CapabilityNotSupported → UNPROCESSABLE_CONTENT with generic message", async () => {
    sendEmailMock.mockRejectedValue(
      new CapabilityNotSupported("Provider does not support HTML send"),
    );

    const createCaller = t.createCallerFactory(appRouter);
    const req = new Request("http://localhost", {
      headers: { Authorization: `Bearer ${secret}` },
    });
    const ctx = await createContext({
      context: { req: { raw: req } } as never,
    });
    const caller = createCaller(ctx);

    const result = caller.sendMail.resend({
      from: "from@example.com",
      to: ["to@example.com"],
    });

    await expect(result).rejects.toMatchObject({
      code: "UNPROCESSABLE_CONTENT",
      message: "Request not supported",
    });

    const err = await result.catch((e) => e);
    expect(err.message).not.toContain("HTML");
    expect(err.message).not.toContain("Provider");
  });

  test("ProviderServerError → BAD_GATEWAY with generic message", async () => {
    sendEmailMock.mockRejectedValue(
      new ProviderServerError("Resend server returned 500"),
    );

    const createCaller = t.createCallerFactory(appRouter);
    const req = new Request("http://localhost", {
      headers: { Authorization: `Bearer ${secret}` },
    });
    const ctx = await createContext({
      context: { req: { raw: req } } as never,
    });
    const caller = createCaller(ctx);

    const result = caller.sendMail.resend({
      from: "from@example.com",
      to: ["to@example.com"],
    });

    await expect(result).rejects.toMatchObject({
      code: "BAD_GATEWAY",
      message: "Provider error",
    });

    const err = await result.catch((e) => e);
    expect(err.message).not.toContain("Resend");
    expect(err.message).not.toContain("500");
  });

  test("unknown error → INTERNAL_SERVER_ERROR with generic message", async () => {
    sendEmailMock.mockRejectedValue(new Error("Unexpected network failure"));

    const createCaller = t.createCallerFactory(appRouter);
    const req = new Request("http://localhost", {
      headers: { Authorization: `Bearer ${secret}` },
    });
    const ctx = await createContext({
      context: { req: { raw: req } } as never,
    });
    const caller = createCaller(ctx);

    const result = caller.sendMail.resend({
      from: "from@example.com",
      to: ["to@example.com"],
    });

    await expect(result).rejects.toMatchObject({
      code: "INTERNAL_SERVER_ERROR",
      message: "Internal error",
    });

    const err = await result.catch((e) => e);
    expect(err.message).not.toContain("network");
    expect(err.message).not.toContain("Unexpected");
  });

  test("successful call is not affected by error mapping", async () => {
    sendEmailMock.mockResolvedValue({
      ok: true,
      providerMessageId: "msg_123",
    } satisfies SendResult);

    const createCaller = t.createCallerFactory(appRouter);
    const req = new Request("http://localhost", {
      headers: { Authorization: `Bearer ${secret}` },
    });
    const ctx = await createContext({
      context: { req: { raw: req } } as never,
    });
    const caller = createCaller(ctx);

    const result = await caller.sendMail.resend({
      from: "from@example.com",
      to: ["to@example.com"],
    });

    expect(result).toEqual({
      ok: true,
      providerMessageId: "msg_123",
    });
  });
});
