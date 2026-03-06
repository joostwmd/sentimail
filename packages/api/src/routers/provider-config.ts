import type { Db } from "@sentimail/db";
import { organization } from "@sentimail/db/schema/auth";
import { providerConfig } from "@sentimail/db/schema/provider-configs";
import { and, eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";

import { protectedProcedure, router } from "../index";

type SessionWithOrg = { activeOrganizationId?: string | null };

async function resolveOrgId(
  db: Db,
  session: SessionWithOrg,
): Promise<string> {
  let orgId = session.activeOrganizationId ?? undefined;
  if (!orgId) {
    const [first] = await db
      .select({ id: organization.id })
      .from(organization)
      .limit(1);
    orgId = first?.id;
  }
  if (!orgId) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "No organization context",
    });
  }
  return orgId;
}

const upsertInputSchema = z.object({
  provider: z.string().min(1),
  defaultFrom: z.string().email().optional(),
  isActive: z.boolean().optional(),
  apiKey: z.string().optional(),
  webhookSecret: z.string().optional(),
});

const removeInputSchema = z.object({
  provider: z.string().min(1),
});

export const providerConfigRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    const db = ctx.db;
    const orgId = await resolveOrgId(db, ctx.session as SessionWithOrg);

    const rows = await db
      .select({
        id: providerConfig.id,
        orgId: providerConfig.orgId,
        provider: providerConfig.provider,
        defaultFrom: providerConfig.defaultFrom,
        isActive: providerConfig.isActive,
        apiKeyRef: providerConfig.apiKeyRef,
        webhookSecretRef: providerConfig.webhookSecretRef,
        createdAt: providerConfig.createdAt,
        updatedAt: providerConfig.updatedAt,
      })
      .from(providerConfig)
      .where(eq(providerConfig.orgId, orgId));

    return rows.map((row) => ({
      id: row.id,
      orgId: row.orgId,
      provider: row.provider,
      defaultFrom: row.defaultFrom,
      isActive: row.isActive,
      hasApiKey: !!row.apiKeyRef,
      hasWebhookSecret: !!row.webhookSecretRef,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    }));
  }),

  upsert: protectedProcedure
    .input(upsertInputSchema)
    .mutation(async ({ ctx, input }) => {
      const db = ctx.db;
      const secretStore = ctx.secretStore;
      const orgId = await resolveOrgId(db, ctx.session as SessionWithOrg);

      const [existing] = await db
        .select({
          defaultFrom: providerConfig.defaultFrom,
          isActive: providerConfig.isActive,
          apiKeyRef: providerConfig.apiKeyRef,
          webhookSecretRef: providerConfig.webhookSecretRef,
        })
        .from(providerConfig)
        .where(
          and(
            eq(providerConfig.orgId, orgId),
            eq(providerConfig.provider, input.provider),
          ),
        )
        .limit(1);

      let apiKeyRef = existing?.apiKeyRef ?? null;
      let webhookSecretRef = existing?.webhookSecretRef ?? null;

      if (input.apiKey !== undefined) {
        const path = `sentimail/${orgId}/${input.provider}/api_key`;
        try {
          await secretStore.put(path, input.apiKey);
          apiKeyRef = path;
        } catch (err) {
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: `Failed to store API key in Vault: ${err instanceof Error ? err.message : String(err)}`,
            cause: err,
          });
        }
      }

      if (input.webhookSecret !== undefined) {
        const path = `sentimail/${orgId}/${input.provider}/webhook_secret`;
        try {
          await secretStore.put(path, input.webhookSecret);
          webhookSecretRef = path;
        } catch (err) {
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: `Failed to store webhook secret in Vault: ${err instanceof Error ? err.message : String(err)}`,
            cause: err,
          });
        }
      }

      const updateSet: Record<string, unknown> = {
        apiKeyRef,
        webhookSecretRef,
        updatedAt: new Date(),
      };
      if (input.defaultFrom !== undefined) {
        updateSet.defaultFrom = input.defaultFrom;
      } else if (existing) {
        updateSet.defaultFrom = existing.defaultFrom;
      } else {
        updateSet.defaultFrom = null;
      }
      if (input.isActive !== undefined) {
        updateSet.isActive = input.isActive;
      } else if (existing) {
        updateSet.isActive = existing.isActive;
      } else {
        updateSet.isActive = true;
      }

      try {
        await db
          .insert(providerConfig)
          .values({
            orgId,
            provider: input.provider,
            defaultFrom: input.defaultFrom ?? null,
            isActive: input.isActive ?? true,
            apiKeyRef,
            webhookSecretRef,
          })
          .onConflictDoUpdate({
            target: [providerConfig.orgId, providerConfig.provider],
            set: updateSet as Record<string, unknown>,
          });
      } catch (e) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to upsert provider config",
          cause: e,
        });
      }

      return { ok: true };
    }),

  remove: protectedProcedure
    .input(removeInputSchema)
    .mutation(async ({ ctx, input }) => {
      const db = ctx.db;
      const secretStore = ctx.secretStore;
      const orgId = await resolveOrgId(db, ctx.session as SessionWithOrg);

      const [existing] = await db
        .select({
          id: providerConfig.id,
          apiKeyRef: providerConfig.apiKeyRef,
          webhookSecretRef: providerConfig.webhookSecretRef,
        })
        .from(providerConfig)
        .where(
          and(
            eq(providerConfig.orgId, orgId),
            eq(providerConfig.provider, input.provider),
          ),
        )
        .limit(1);

      if (!existing) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Provider config not found",
        });
      }

      if (existing.apiKeyRef) {
        try {
          await secretStore.delete(existing.apiKeyRef);
        } catch (err) {
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: `Failed to delete API key from Vault: ${err instanceof Error ? err.message : String(err)}`,
            cause: err,
          });
        }
      }

      if (existing.webhookSecretRef) {
        try {
          await secretStore.delete(existing.webhookSecretRef);
        } catch (err) {
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: `Failed to delete webhook secret from Vault: ${err instanceof Error ? err.message : String(err)}`,
            cause: err,
          });
        }
      }

      await db
        .delete(providerConfig)
        .where(eq(providerConfig.id, existing.id));

      return { ok: true };
    }),
});
