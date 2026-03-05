import { describe, expect, test } from "vitest";
import { Hono } from "hono";

import { authMiddleware } from "../middleware/auth.js";

const secret = process.env.GATEWAY_SECRET!;

describe("auth middleware", () => {
  const app = new Hono();
  app.use("/send-mail/*", authMiddleware);
  app.post("/send-mail/:provider", (c) => c.json({ ok: true }, 200));
  app.get("/health", (c) => c.json({ status: "ok" }));

  test("valid Bearer token passes through to handler", async () => {
    const res = await app.request("/send-mail/resend", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secret}`,
      },
    });

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
  });

  test("missing Authorization header returns 401", async () => {
    const res = await app.request("/send-mail/resend", {
      method: "POST",
    });

    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ ok: false, error: "Unauthorized" });
  });

  test("wrong token returns 401", async () => {
    const res = await app.request("/send-mail/resend", {
      method: "POST",
      headers: {
        Authorization: "Bearer wrong-secret",
      },
    });

    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ ok: false, error: "Unauthorized" });
  });

  test("malformed Authorization (no Bearer prefix) returns 401", async () => {
    const res = await app.request("/send-mail/resend", {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from("user:pass").toString("base64")}`,
      },
    });

    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ ok: false, error: "Unauthorized" });
  });

  test("Bearer with empty token returns 401", async () => {
    const res = await app.request("/send-mail/resend", {
      method: "POST",
      headers: {
        Authorization: "Bearer ",
      },
    });

    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ ok: false, error: "Unauthorized" });
  });

  test("/health remains public without auth", async () => {
    const res = await app.request("/health", {
      method: "GET",
    });

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: "ok" });
  });
});
