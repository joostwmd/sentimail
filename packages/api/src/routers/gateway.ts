import { SentimailClient } from "@sentimail/client";
import { env } from "@sentimail/env/server";
import { z } from "zod";

import { protectedProcedure, router } from "../index";

const sendTestEmailInputSchema = z.object({
  provider: z.enum(["resend"]),
  from: z.string().min(1),
  to: z.array(z.email()).min(1),
  subject: z.string().optional(),
  html: z.string().optional(),
  text: z.string().optional(),
});

export const gatewayRouter = router({
  sendTestEmail: protectedProcedure
    .input(sendTestEmailInputSchema)
    .mutation(async ({ input }) => {
      console.log("[sendTestEmail] input:", JSON.stringify(input, null, 2));

      try {
        const gatewayUrl = env.GATEWAY_URL;
        const secret = env.GATEWAY_SECRET;
        console.log("[sendTestEmail] env:", {
          GATEWAY_URL: gatewayUrl,
          GATEWAY_SECRET_set: !!secret,
          GATEWAY_SECRET_length: secret?.length ?? 0,
        });

        const client = new SentimailClient({
          gatewayUrl,
          secret,
          provider: input.provider,
        });
        console.log("[sendTestEmail] SentimailClient created, gatewayUrl:", gatewayUrl);

        const payload = {
          from: input.from,
          to: input.to,
          subject: input.subject,
          html: input.html,
          text: input.text,
        };
        console.log("[sendTestEmail] calling client.send with payload:", JSON.stringify(payload, null, 2));

        const result = await client.send(payload);
        console.log("[sendTestEmail] client.send result:", JSON.stringify(result, null, 2));

        if (!result.ok) {
          console.error("[sendTestEmail] gateway returned error:", result.error, "statusCode:", result.statusCode);
        }

        return result;
      } catch (err) {
        console.error("[sendTestEmail] caught error:", err);
        console.error("[sendTestEmail] error name:", err instanceof Error ? err.name : "unknown");
        console.error("[sendTestEmail] error message:", err instanceof Error ? err.message : String(err));
        console.error("[sendTestEmail] error stack:", err instanceof Error ? err.stack : "no stack");
        throw err;
      }
    }),
});
