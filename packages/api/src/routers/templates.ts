import { SentimailClient } from "@sentimail/client";
import type { Db } from "@sentimail/db";
import { organization } from "@sentimail/db/schema/auth";
import { providerConfig } from "@sentimail/db/schema/provider-configs";
import { templates } from "@sentimail/db/schema/templates";
import { env } from "@sentimail/env/server";
import {
  getTemplate,
  listTemplates,
} from "@sentimail/providers";
import {
  CapabilityNotSupported,
  ProviderAuthError,
  ProviderRateLimitError,
  ProviderServerError,
} from "@sentimail/shared-types";
import type { SupportedProvider } from "@sentimail/shared-types";
import { and, eq, inArray } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";

import { protectedProcedure, router } from "../index";

const syncInputSchema = z.object({
  provider: z.string().optional(),
});

const listInputSchema = z.object({
  provider: z.string().optional(),
});

const setActiveInputSchema = z.object({
  templateId: z.string().uuid(),
  isActive: z.boolean(),
});

const sendTestInputSchema = z.object({
  templateId: z.string().uuid(),
  to: z.string().email(),
  templateData: z.record(z.string(), z.string()).optional(),
});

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
  list: protectedProcedure
    .input(listInputSchema)
    .query(async ({ ctx, input }) => {
      const db = ctx.db;
      const orgId = await resolveOrgId(db, ctx.session as SessionWithOrg);



      const conditions = [
        eq(templates.orgId, orgId),
        ...(input.provider ? [eq(templates.provider, input.provider)] : []),
      ];

      const rows = await db
        .select({
          id: templates.id,
          orgId: templates.orgId,
          provider: templates.provider,
          providerTemplateId: templates.providerTemplateId,
          name: templates.name,
          alias: templates.alias,
          isActive: templates.isActive,
          variables: templates.variables,
          createdAt: templates.createdAt,
          updatedAt: templates.updatedAt,
          syncedAt: templates.syncedAt,
        })
        .from(templates)
        .where(and(...conditions))
        .orderBy(templates.name);

      return rows;
    }),

  setActive: protectedProcedure
    .input(setActiveInputSchema)
    .mutation(async ({ ctx, input }) => {
      const db = ctx.db;
      const orgId = await resolveOrgId(db, ctx.session as SessionWithOrg);

      const [existing] = await db
        .select({ id: templates.id, orgId: templates.orgId })
        .from(templates)
        .where(eq(templates.id, input.templateId))
        .limit(1);

      if (!existing || existing.orgId !== orgId) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Template not found",
        });
      }

      await db
        .update(templates)
        .set({
          isActive: input.isActive,
          updatedAt: new Date(),
        })
        .where(eq(templates.id, input.templateId));

      return { ok: true };
    }),

  sync: protectedProcedure
    .input(syncInputSchema)
    .mutation(async ({ ctx, input }) => {
      const db = ctx.db;
      const orgId = await resolveOrgId(db, ctx.session as SessionWithOrg);

      const configCondition = and(
        eq(providerConfig.orgId, orgId),
        eq(providerConfig.isActive, true),
      );
      let configs = await db
        .select()
        .from(providerConfig)
        .where(
          input.provider
            ? and(configCondition, eq(providerConfig.provider, input.provider))
            : configCondition,
        );

      // Fallback: when no provider config exists, use env Resend key for resend provider
      const targetProvider = input.provider ?? "resend";
      if (configs.length === 0 && targetProvider === "resend") {
        const envKey = env.RESEND_API_KEY ?? env.SYSTEM_EMAIL_API_KEY;
        if (envKey) {
          configs = [
            {
              id: "",
              orgId,
              provider: "resend" as const,
              webhookSecretRef: null,
              apiKeyRef: null,
              defaultFrom: null,
              isActive: true,
              createdAt: new Date(),
              updatedAt: new Date(),
            },
          ];
        }
      }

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

        const apiKey = resolveApiKey(config.provider, {
          apiKeyRef: config.apiKeyRef,
        });
        const now = new Date();

        for (const tpl of fetchedTemplates) {
          let detail: { name: string; alias?: string; variables?: unknown } = tpl;
          try {
            const full = await getTemplate({
              provider: config.provider,
              templateId: tpl.providerTemplateId,
              apiKey,
            });
            detail = full;
          } catch {
            // Provider may not support getTemplate; use list data
          }

          const variablesJson = JSON.stringify(detail.variables) as unknown as { key: string; type: string; fallbackValue?: string | number | null }[];

          try {
            await db
              .insert(templates)
              .values({
                orgId,
                provider: config.provider,
                providerTemplateId: tpl.providerTemplateId,
                name: detail.name,
                alias: detail.alias ?? null,
                variables: variablesJson,
                syncedAt: now,
              })
              .onConflictDoUpdate({
                target: [
                  templates.orgId,
                  templates.provider,
                  templates.providerTemplateId,
                ],
                set: {
                  name: detail.name,
                  alias: detail.alias ?? null,
                  variables: variablesJson,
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

  sendTest: protectedProcedure
    .input(sendTestInputSchema)
    .mutation(async ({ ctx, input }) => {
      const db = ctx.db;
      const orgId = await resolveOrgId(db, ctx.session as SessionWithOrg);

      const [tpl] = await db
        .select({
          id: templates.id,
          orgId: templates.orgId,
          provider: templates.provider,
          providerTemplateId: templates.providerTemplateId,
        })
        .from(templates)
        .where(eq(templates.id, input.templateId))
        .limit(1);

      if (!tpl || tpl.orgId !== orgId) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Template not found",
        });
      }

      const [config] = await db
        .select({ defaultFrom: providerConfig.defaultFrom })
        .from(providerConfig)
        .where(
          and(
            eq(providerConfig.orgId, orgId),
            eq(providerConfig.provider, tpl.provider),
            eq(providerConfig.isActive, true),
          ),
        )
        .limit(1);

      const from = config?.defaultFrom ?? env.SYSTEM_FROM_EMAIL;

      const client = new SentimailClient({
        gatewayUrl: env.GATEWAY_URL,
        secret: env.GATEWAY_SECRET,
        provider: tpl.provider as SupportedProvider,
      });

      try {
        return await client.send({
          from,
          to: [input.to],
          templateId: tpl.providerTemplateId,
          templateData: input.templateData,
        });
      } catch (err) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message:
            err instanceof Error ? err.message : "Failed to send test email",
        });
      }
    }),
});
