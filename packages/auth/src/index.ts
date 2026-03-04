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
import { sendSystemEmail } from "./system-email.js";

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
  emailVerification: {
    sendVerificationEmail: async ({ user, url }) => {
      const sent = await sendSystemEmail({
        to: user.email,
        subject: "Verify your email",
        html: `Click to verify your email: <a href="${url}">${url}</a>`,
      });
      if (!sent) {
        console.log("[auth] Verification link (manual):", url);
      }
    },
  },
  emailAndPassword: {
    enabled: true,
    sendResetPassword: async ({ user, url }) => {
      const sent = await sendSystemEmail({
        to: user.email,
        subject: "Reset your password",
        html: `Click to reset your password: <a href="${url}">${url}</a>`,
      });
      if (!sent) {
        console.log("[auth] Reset password link (manual):", url);
      }
    },
  },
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
      sendInvitationEmail: async (data) => {
        const inviteLink = `${env.CORS_ORIGIN}/accept-invitation/${data.id}`;
        const inviterName =
          data.inviter?.user?.name ?? data.inviter?.user?.email ?? "A team member";
        const sent = await sendSystemEmail({
          to: data.email,
          subject: `You're invited to join ${data.organization.name}`,
          html: `${inviterName} invited you to join ${data.organization.name}. Click to accept: <a href="${inviteLink}">${inviteLink}</a>`,
        });
        if (!sent) {
          console.log("[auth] Invitation link (manual):", inviteLink);
        }
      },
    }),
  ],
});
