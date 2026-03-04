import { ac, admin, member, owner } from "@sentimail/permissions";
import { env } from "@sentimail/env/web";
import { createAuthClient } from "better-auth/react";
import { organizationClient } from "better-auth/client/plugins";

export const authClient = createAuthClient({
  baseURL: env.VITE_SERVER_URL,
  plugins: [
    organizationClient({
      ac,
      roles: { owner, admin, member },
    }),
  ],
});
