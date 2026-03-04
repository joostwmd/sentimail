import { db } from "@sentimail/db";
import { invitation } from "@sentimail/db/schema/auth";
import * as schema from "@sentimail/db/schema/auth";
import { env } from "@sentimail/env/server";
import { ac, admin, member, owner } from "@sentimail/permissions";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { organization } from "better-auth/plugins/organization";
import { and, eq, gt } from "drizzle-orm";

export const auth = betterAuth({
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
        if (ctx.path !== "/sign-up/email") {
          return;
        }
        const email = ctx.body?.email;
        if (!email || typeof email !== "string") {
          throw new APIError("BAD_REQUEST", {
            message: "Email is required for sign-up.",
          });
        }

        
        const normalizedEmail = email.toLowerCase().trim();
        const [pendingInvite] = await db
          .select()
          .from(invitation)
          .where(
            and(
              eq(invitation.email, normalizedEmail),
              eq(invitation.status, "pending"),
              gt(invitation.expiresAt, new Date()),
            ),
          )
          .limit(1);
        if (!pendingInvite) {
          throw new APIError("FORBIDDEN", {
            message:
              "Sign-up is invite-only. You must have a pending organization invitation to create an account.",
          });
        }
      }),
  },
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: schema,
  }),
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  trustedOrigins: [env.CORS_ORIGIN],
  emailAndPassword: {
    enabled: true,
  },
  advanced: {
    defaultCookieAttributes: {
      sameSite: "none",
      secure: true,
      httpOnly: true,
    },
  },
  plugins: [
    organization({
      ac,
      roles: { owner, admin, member },
    }),
  ],
});
