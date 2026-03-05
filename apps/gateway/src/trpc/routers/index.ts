import { router } from "../index.js";

import { sendMailRouter } from "./send-mail.js";

export const appRouter = router({
  sendMail: sendMailRouter,
});

export type AppRouter = typeof appRouter;
