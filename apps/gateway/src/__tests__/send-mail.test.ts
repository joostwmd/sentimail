import { beforeEach, describe, expect, test, vi } from "vitest";

import * as providers from "@sentimail/providers";
import type { SendResult } from "@sentimail/providers";

import { t } from "../trpc/index.js";
import { appRouter } from "../trpc/routers/index.js";
import { createContext } from "../trpc/context.js";

vi.mock("@sentimail/db", () => ({
  db: {},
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
});
