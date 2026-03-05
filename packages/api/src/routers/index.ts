import { protectedProcedure, publicProcedure, router } from "../index";

import { gatewayRouter } from "./gateway";

export const appRouter = router({
  healthCheck: publicProcedure.query(() => {
    return "OK";
  }),
  privateData: protectedProcedure.query(({ ctx }) => {
    return {
      message: "This is private",
      user: ctx.session.user,
    };
  }),
  gateway: gatewayRouter,
});
export type AppRouter = typeof appRouter;
