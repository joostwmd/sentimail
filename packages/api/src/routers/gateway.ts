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
      console.log("send email input", input);
      const client = new SentimailClient({
        gatewayUrl: env.GATEWAY_URL,
        secret: env.GATEWAY_SECRET,
        provider: input.provider,
      });

      const payload = {
        from: input.from,
        to: input.to,
        subject: input.subject,
        html: input.html,
        text: input.text,
      };

      return client.send(payload);
    }),
});
