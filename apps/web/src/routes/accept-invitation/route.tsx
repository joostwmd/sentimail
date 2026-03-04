import { createFileRoute, redirect, Outlet } from "@tanstack/react-router";

import { authClient } from "@/lib/auth-client";

export const Route = createFileRoute("/accept-invitation")({
  beforeLoad: async ({ location }) => {
    const session = await authClient.getSession();
    if (!session.data) {
      throw redirect({
        to: "/login",
        search: { redirect: location.pathname },
      });
    }
  },
  component: AcceptInvitationLayout,
});

function AcceptInvitationLayout() {
  return <Outlet />;
}
