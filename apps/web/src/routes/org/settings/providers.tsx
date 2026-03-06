import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { authClient } from "@/lib/auth-client";

import { ProviderConfigList } from "@/components/settings/provider-config-list";

export const Route = createFileRoute("/org/settings/providers")({
  component: ProvidersSettingsPage,
});

function ProvidersSettingsPage() {
  const { session } = Route.useRouteContext();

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
      ?.activeOrganizationId ?? session.data?.session?.activeOrganizationId;

  const organization = orgs?.find((o) => o.id === activeOrgId) ?? orgs?.[0];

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
        <h1 className="text-2xl font-bold">Provider configuration</h1>
      </div>
      <ProviderConfigList organizationId={organization.id} />
    </div>
  );
}
