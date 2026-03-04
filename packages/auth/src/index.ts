import { db } from "@sentimail/db";
import { invitation, member as memberTable } from "@sentimail/db/schema/auth";
import * as schema from "@sentimail/db/schema/auth";
import { env } from "@sentimail/env/server";
import { ac, admin, member, owner } from "@sentimail/permissions";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { organization as orgPlugin } from "better-auth/plugins/organization";
import { and, eq, gt } from "drizzle-orm";

async function getInitialOrganization(userId: string) {
  const [firstMember] = await db
    .select({ organizationId: memberTable.organizationId })
    .from(memberTable)
    .where(eq(memberTable.userId, userId))
    .orderBy(memberTable.createdAt)
    .limit(1);
  return firstMember ?? null;
}

export const auth = betterAuth({
  databaseHooks: {
    session: {
      create: {
        before: async (session) => {
          const org = await getInitialOrganization(session.userId);
          console.log("before session create", org);
          return {
            data: {
              ...session,
              activeOrganizationId: org?.organizationId ?? null,
            },
          };
        },
      },
    },
  },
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

      // Seed: server-side signUpEmail passes X-Seed header with BETTER_AUTH_SECRET to bypass invite-only
      const seedToken = ctx.headers?.get?.("x-seed");
      if (seedToken === env.BETTER_AUTH_SECRET) {
        return;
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
    orgPlugin({
      allowUserToCreateOrganization: false,
      ac,
      roles: { owner, admin, member },
    }),
  ],
});
