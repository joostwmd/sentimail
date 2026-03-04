import { useQuery } from "@tanstack/react-query";

import { authClient } from "@/lib/auth-client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import type { InvitationWithDetails } from "./invitation-cell";
import { InvitationCell } from "./invitation-cell";

export interface OrganizationInvitationsCardProps {
  organizationId: string;
  className?: string;
}

export function OrganizationInvitationsCard({
  organizationId,
  className,
}: OrganizationInvitationsCardProps) {
  const { data, refetch } = useQuery({
    queryKey: ["org-invitations", organizationId],
    queryFn: async () => {
      const result = await authClient.organization.listInvitations({
        query: { organizationId },
      });

      console.log("result list invitations", result.data);
      if (result.error) throw result.error;
      return result.data ?? { invitations: [] };
    },
  });

  const invitations = data as InvitationWithDetails[];
  const pendingInvitations = invitations.filter((i) => i.status === "pending");

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>Pending invitations</CardTitle>
        <CardDescription>
          Invitations that have been sent but not yet accepted.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {pendingInvitations.length === 0 ? (
          <p className="text-sm text-muted-foreground">No pending invitations.</p>
        ) : (
          pendingInvitations.map((invitation) => (
            <InvitationCell
              key={invitation.id}
              invitation={invitation}
              onCancelled={() => refetch()}
            />
          ))
        )}
      </CardContent>
    </Card>
  );
}
