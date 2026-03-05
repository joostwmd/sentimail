import { sendEmail } from "@sentimail/providers";
import { env } from "@sentimail/env/gateway";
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
    .mutation(async ({ input }) => {
      const result = await sendEmail({
        provider: "resend",
        payload: input,
        apiKey: env.RESEND_API_KEY,
      });
      return result;
    }),
});
