import { createMiddleware } from "hono/factory";
import { env } from "@sentimail/env/gateway";
import { timingSafeEqual } from "node:crypto";

/**
 * Hono middleware that validates Authorization: Bearer <token> against GATEWAY_SECRET.
 * Uses timing-safe comparison to prevent timing attacks.
 * Returns 401 JSON on missing, malformed, or invalid token.
 */
export const authMiddleware = createMiddleware(async (c, next) => {
  const authHeader = c.req.header("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return c.json({ ok: false, error: "Unauthorized" }, 401);
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return c.json({ ok: false, error: "Unauthorized" }, 401);
  }

  const secret = env.GATEWAY_SECRET;
  const secretBuf = Buffer.from(secret, "utf8");
  const tokenBuf = Buffer.from(token, "utf8");

  // timingSafeEqual requires same-length buffers; pad to avoid timing leaks when lengths differ
  const len = Math.max(secretBuf.length, tokenBuf.length);
  const a = Buffer.alloc(len, 0);
  const b = Buffer.alloc(len, 0);
  secretBuf.copy(a);
  tokenBuf.copy(b);

  if (!timingSafeEqual(a, b)) {
    return c.json({ ok: false, error: "Unauthorized" }, 401);
  }

  return next();
});
