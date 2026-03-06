import { db } from "@sentimail/db";
import { organization } from "@sentimail/db/schema/auth";
import { providerConfig } from "@sentimail/db/schema/provider-configs";
import { sentEmails } from "@sentimail/db/schema/sent-emails";
import { sendEmail } from "@sentimail/providers";
import { TRPCError } from "@trpc/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";

import { bearerProcedure, router } from "../index.js";
import { errorMappingMiddleware } from "../middleware/error-mapping.js";

const emailPayloadSchema = z.object({
  from: z.string().min(1),
  to: z.array(z.email()).min(1),
  subject: z.string().optional(),
  html: z.string().optional(),
  text: z.string().optional(),
  templateId: z.string().optional(),
  templateData: z.record(z.string(), z.string()).optional(),
  metadata: z.record(z.string(), z.string()).optional(),
  replyTo: z.email().optional(),
  cc: z.array(z.email()).optional(),
  bcc: z.array(z.email()).optional(),
});

const sendProcedure = bearerProcedure.use(
  errorMappingMiddleware as Parameters<typeof bearerProcedure.use>[0],
);

export const sendMailRouter = router({
  resend: sendProcedure
    .input(emailPayloadSchema)
    .mutation(async ({ ctx, input }) => {
      console.log("[sendMail.resend] received input:", { from: input.from, to: input.to, subject: input.subject });

      try {
        console.log("[sendMail.resend] fetching orgs...");
        const orgs = await db
          .select({ id: organization.id })
          .from(organization)
          .limit(1);

        if (orgs.length === 0) {
          console.error("[sendMail.resend] no orgs found in DB");
          throw new TRPCError({
            code: "UNPROCESSABLE_CONTENT",
            message: "Provider not configured",
          });
        }

        const orgId = orgs[0]!.id;
        console.log("[sendMail.resend] orgId:", orgId);

        console.log("[sendMail.resend] fetching provider config...");
        const [config] = await db
          .select()
          .from(providerConfig)
          .where(
            and(
              eq(providerConfig.orgId, orgId),
              eq(providerConfig.provider, "resend"),
              eq(providerConfig.isActive, true),
            ),
          )
          .limit(1);

        if (!config?.apiKeyRef) {
          console.error("[sendMail.resend] no provider config or apiKeyRef for orgId:", orgId);
          throw new TRPCError({
            code: "UNPROCESSABLE_CONTENT",
            message: "Provider not configured",
          });
        }

        console.log("[sendMail.resend] fetching API key from vault, path:", config.apiKeyRef);
        const apiKey = await ctx.secretStore.get(config.apiKeyRef);
        console.log("[sendMail.resend] API key retrieved, length:", apiKey?.length ?? 0);

        console.log("[sendMail.resend] calling sendEmail...");
        const result = await sendEmail({
          provider: "resend",
          payload: input,
          apiKey,
        });
        console.log("[sendMail.resend] sendEmail result:", { ok: result.ok, error: result.ok ? undefined : result.error });

        if (result.ok) {
          try {
            await (ctx.db as typeof db).insert(sentEmails).values({
              provider: "resend",
              providerMessageId: result.providerMessageId ?? null,
              from: input.from,
              to: JSON.stringify(input.to),
              subject: input.subject ?? null,
              templateId: input.templateId ?? null,
              sentViaGateway: true,
              isSystem: false,
              rawProviderResponse: result as unknown as Record<string, unknown>,
              sentAt: new Date(),
              orgId,
            });
          } catch (err) {
            console.error("[sendMail.resend] Failed to log send to sent_emails:", err);
            // Do not fail the send response per SENTIMAIL-048
          }
        }

        return result;
      } catch (err) {
        console.error("[sendMail.resend] caught error:", err);
        console.error("[sendMail.resend] error name:", err instanceof Error ? err.name : "unknown");
        console.error("[sendMail.resend] error message:", err instanceof Error ? err.message : String(err));
        console.error("[sendMail.resend] error stack:", err instanceof Error ? err.stack : "no stack");
        throw err;
      }
    }),
});
