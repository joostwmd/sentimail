import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { authClient } from "@/lib/auth-client";

import {
  DeleteOrganizationCard,
  OrganizationInvitationsCard,
  OrganizationMembersCard,
} from "@/components/organization";

export const Route = createFileRoute("/org/settings/organization")({
  component: OrganizationSettingsPage,
});

function OrganizationSettingsPage() {
  const { session } = Route.useRouteContext();
  const userId = session.data?.user?.id ?? "";

  const { data: orgs, isLoading: orgsLoading } = useQuery({
    queryKey: ["user-organizations"],
    queryFn: async () => {
      const result = await authClient.organization.list();
      if (result.error) throw result.error;
      return result.data ?? [];
    },
  });

  const activeOrgId =
    (session.data?.session as { activeOrganizationId?: string } | undefined)
      ?.activeOrganizationId ?? session.data?.session.activeOrganizationId

  const organization = orgs?.find((o) => o.id === activeOrgId) ?? orgs?.[0];

  const { data: members } = useQuery({
    queryKey: ["org-members", organization?.id ?? ""],
    queryFn: async () => {
      if (!organization?.id) return { members: [] };
      const result = await authClient.organization.listMembers({
        query: { organizationId: organization.id },
      });
      if (result.error) throw result.error;
      return result.data ?? { members: [] };
    },
    enabled: !!organization?.id,
  });

  const currentMember = (members?.members ?? []).find(
    (m: { userId: string }) => m.userId === userId
  );
  const currentUserRole = (currentMember as { role?: string })?.role ?? "member";

  if (orgsLoading || !organization) {
    return (
      <div className="container mx-auto max-w-2xl px-4 py-8">
        {orgsLoading ? (
          <p className="text-muted-foreground">Loading...</p>
        ) : (
          <p className="text-muted-foreground">No organization found.</p>
        )}
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-2xl space-y-8 px-4 py-8">
      <div>
        <h1 className="text-2xl font-bold">Organization settings</h1>
        <p className="text-muted-foreground">{organization.name}</p>
      </div>
      <OrganizationMembersCard
        organizationId={organization.id}
        currentUserId={userId}
        currentUserRole={currentUserRole}
      />
      <OrganizationInvitationsCard organizationId={organization.id} />
      <DeleteOrganizationCard
        organizationId={organization.id}
        organizationName={organization.name}
      />
    </div>
  );
}
