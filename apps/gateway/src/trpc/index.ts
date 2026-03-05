import { initTRPC, TRPCError } from "@trpc/server";
import { timingSafeEqual } from "node:crypto";

import { env } from "@sentimail/env/gateway";

import type { GatewayContext } from "./context.js";

export const t = initTRPC.context<GatewayContext>().create();

export const router = t.router;

export const bearerProcedure = t.procedure.use(({ ctx, next }) => {
  const authHeader = ctx.headers.get("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Authentication required",
      cause: "Missing or malformed Authorization header",
    });
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Authentication required",
      cause: "Empty Bearer token",
    });
  }

  const secret = env.GATEWAY_SECRET;
  const secretBuf = Buffer.from(secret, "utf8");
  const tokenBuf = Buffer.from(token, "utf8");

  const len = Math.max(secretBuf.length, tokenBuf.length);
  const a = Buffer.alloc(len, 0);
  const b = Buffer.alloc(len, 0);
  secretBuf.copy(a);
  tokenBuf.copy(b);

  if (!timingSafeEqual(a, b)) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Authentication required",
      cause: "Invalid token",
    });
  }

  return next({
    ctx: {
      ...ctx,
    },
  });
});
