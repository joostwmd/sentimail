import { beforeEach, describe, expect, test, vi } from "vitest";

import { sentEmails } from "@sentimail/db/schema/sent-emails";
import * as providers from "@sentimail/providers";
import type { SendResult } from "@sentimail/providers";

import { t } from "../trpc/index.js";
import { appRouter } from "../trpc/routers/index.js";
import { createContext } from "../trpc/context.js";

const { mockSelect, insertMock, valuesMock, mockGet } = vi.hoisted(() => {
  const values = vi.fn().mockResolvedValue(undefined);
  const insert = vi.fn().mockReturnValue({ values });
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
  return {
    mockSelect: select,
    insertMock: insert,
    valuesMock: values,
    mockGet: get,
  };
});

vi.mock("@sentimail/db", () => ({
  db: {
    select: mockSelect,
    insert: insertMock,
  },
}));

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

describe("sendMail.resend", () => {
  const secret = process.env.GATEWAY_SECRET!;

  beforeEach(() => {
    vi.clearAllMocks();
    valuesMock.mockResolvedValue(undefined);
    insertMock.mockReturnValue({ values: valuesMock });
    sendEmailMock.mockResolvedValue({
      ok: true,
      providerMessageId: "msg_123",
    } satisfies SendResult);
  });

  test("valid Bearer token and payload returns SendResult", async () => {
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
      subject: "Test",
    });

    expect(result).toEqual({
      ok: true,
      providerMessageId: "msg_123",
    });
    expect(sendEmailMock).toHaveBeenCalledTimes(1);
    expect(sendEmailMock).toHaveBeenCalledWith({
      provider: "resend",
      payload: {
        from: "from@example.com",
        to: ["to@example.com"],
        subject: "Test",
      },
      apiKey: expect.any(String),
    });

    expect(insertMock).toHaveBeenCalledTimes(1);
    expect(insertMock).toHaveBeenCalledWith(sentEmails);
    expect(valuesMock).toHaveBeenCalledWith(
      expect.objectContaining({
        provider: "resend",
        providerMessageId: "msg_123",
        from: "from@example.com",
        to: '["to@example.com"]',
        subject: "Test",
        templateId: null,
        sentViaGateway: true,
        isSystem: false,
        orgId: "org_1",
        rawProviderResponse: { ok: true, providerMessageId: "msg_123" },
      })
    );
    expect(valuesMock.mock.calls[0]?.[0]).toMatchObject({
      sentAt: expect.any(Date),
    });
  });

  test("missing Bearer returns UNAUTHORIZED", async () => {
    const createCaller = t.createCallerFactory(appRouter);
    const req = new Request("http://localhost");
    const ctx = await createContext({
      context: { req: { raw: req } } as never,
    });
    const caller = createCaller(ctx);

    await expect(
      caller.sendMail.resend({
        from: "from@example.com",
        to: ["to@example.com"],
      }),
    ).rejects.toMatchObject({
      code: "UNAUTHORIZED",
    });

    expect(sendEmailMock).not.toHaveBeenCalled();
  });

  test("invalid Bearer token returns UNAUTHORIZED", async () => {
    const createCaller = t.createCallerFactory(appRouter);
    const req = new Request("http://localhost", {
      headers: { Authorization: "Bearer wrong-token" },
    });
    const ctx = await createContext({
      context: { req: { raw: req } } as never,
    });
    const caller = createCaller(ctx);

    await expect(
      caller.sendMail.resend({
        from: "from@example.com",
        to: ["to@example.com"],
      }),
    ).rejects.toMatchObject({
      code: "UNAUTHORIZED",
    });

    expect(sendEmailMock).not.toHaveBeenCalled();
  });

  test("failed send does not insert into sent_emails", async () => {
    sendEmailMock.mockResolvedValueOnce({
      ok: false,
      error: "Validation failed",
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
      subject: "Test",
    });

    expect(result).toEqual({
      ok: false,
      error: "Validation failed",
    });
    expect(insertMock).not.toHaveBeenCalled();
    expect(valuesMock).not.toHaveBeenCalled();
  });

  test("insert failure does not block SendResult response", async () => {
    valuesMock.mockRejectedValueOnce(new Error("DB connection failed"));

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
      subject: "Test",
    });

    expect(result).toEqual({
      ok: true,
      providerMessageId: "msg_123",
    });
  });
});
