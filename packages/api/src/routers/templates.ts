import { organization } from "@sentimail/db/schema/auth";
import { providerConfig } from "@sentimail/db/schema/provider-configs";
import { templates } from "@sentimail/db/schema/templates";
import { env } from "@sentimail/env/server";
import { listTemplates } from "@sentimail/providers";
import {
  CapabilityNotSupported,
  ProviderAuthError,
  ProviderRateLimitError,
  ProviderServerError,
} from "@sentimail/shared-types";
import { and, eq, inArray } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";

import { protectedProcedure, router } from "../index";

const syncInputSchema = z.object({
  provider: z.string().optional(),
});

function resolveApiKey(
  provider: string,
  _config: { apiKeyRef: string | null },
): string {
  // Phase 11: when api_key_ref is set, read from Vault — for now skip
  if (provider === "resend") {
    const key = env.RESEND_API_KEY ?? env.SYSTEM_EMAIL_API_KEY;
    if (!key) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "No API key configured for provider",
      });
    }
    return key;
  }
  throw new TRPCError({
    code: "BAD_REQUEST",
    message: "No API key configured for provider",
  });
}

export const templatesRouter = router({
  sync: protectedProcedure
    .input(syncInputSchema)
    .mutation(async ({ ctx, input }) => {
      const db = ctx.db;
      type SessionWithOrg = { activeOrganizationId?: string | null };
      let orgId =
        (ctx.session as SessionWithOrg).activeOrganizationId ?? undefined;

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

      const configCondition = and(
        eq(providerConfig.orgId, orgId),
        eq(providerConfig.isActive, true),
      );
      const configs = await db
        .select()
        .from(providerConfig)
        .where(
          input.provider
            ? and(configCondition, eq(providerConfig.provider, input.provider))
            : configCondition,
        );

      let synced = 0;
      let deleted = 0;

      for (const config of configs) {
        let fetchedTemplates;
        try {
          const apiKey = resolveApiKey(config.provider, {
            apiKeyRef: config.apiKeyRef,
          });
          fetchedTemplates = await listTemplates({
            provider: config.provider,
            apiKey,
          });
        } catch (err) {
          if (err instanceof CapabilityNotSupported) {
            throw new TRPCError({
              code: "BAD_REQUEST",
              message: "Provider does not support listing templates",
            });
          }
          if (err instanceof ProviderAuthError) {
            throw new TRPCError({
              code: "BAD_REQUEST",
              message: "Invalid API key for provider",
            });
          }
          if (
            err instanceof ProviderRateLimitError ||
            err instanceof ProviderServerError
          ) {
            throw new TRPCError({
              code: "INTERNAL_SERVER_ERROR",
              message: "Provider request failed",
            });
          }
          throw err;
        }

        const now = new Date();
        for (const tpl of fetchedTemplates) {
          try {
            await db
              .insert(templates)
              .values({
                orgId,
                provider: config.provider,
                providerTemplateId: tpl.providerTemplateId,
                name: tpl.name,
                alias: tpl.alias ?? null,
                syncedAt: now,
              })
              .onConflictDoUpdate({
                target: [
                  templates.orgId,
                  templates.provider,
                  templates.providerTemplateId,
                ],
                set: {
                  name: tpl.name,
                  alias: tpl.alias ?? null,
                  syncedAt: now,
                  updatedAt: now,
                },
              });
            synced++;
          } catch (e) {
            throw new TRPCError({
              code: "INTERNAL_SERVER_ERROR",
              message: "Failed to upsert template",
              cause: e,
            });
          }
        }

        const fetchedIds = fetchedTemplates.map((t) => t.providerTemplateId);
        const existingRows = await db
          .select({ providerTemplateId: templates.providerTemplateId })
          .from(templates)
          .where(
            and(
              eq(templates.orgId, orgId),
              eq(templates.provider, config.provider),
            ),
          );

        const toDelete = existingRows.filter(
          (r) => !fetchedIds.includes(r.providerTemplateId),
        );
        if (toDelete.length > 0) {
          await db
            .delete(templates)
            .where(
              and(
                eq(templates.orgId, orgId),
                eq(templates.provider, config.provider),
                inArray(
                  templates.providerTemplateId,
                  toDelete.map((r) => r.providerTemplateId),
                ),
              ),
            );
          deleted += toDelete.length;
        }
      }

      return { synced, deleted };
    }),
});
