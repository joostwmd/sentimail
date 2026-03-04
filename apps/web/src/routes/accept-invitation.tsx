import { createFileRoute } from "@tanstack/react-router";

import { AcceptInvitationCard } from "@/components/organization";

export const Route = createFileRoute("/accept-invitation")({
  component: AcceptInvitationPage,
});

function AcceptInvitationPage() {
  return (
    <div className="container mx-auto max-w-md px-4 py-8">
      <AcceptInvitationCard />
    </div>
  );
}
