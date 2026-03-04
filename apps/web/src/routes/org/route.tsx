import { createFileRoute, redirect, Outlet } from "@tanstack/react-router";

import { authClient } from "@/lib/auth-client";

export const Route = createFileRoute("/org")({
  beforeLoad: async () => {
    const session = await authClient.getSession();
    console.log("before load org", session);
    if (!session.data) {
      throw redirect({ to: "/login", search: { redirect: undefined } });
    }
    return { session };
  },
  component: OrgLayout,
});

function OrgLayout() {
  return <Outlet />;
}
