import { UserPlusIcon } from "lucide-react";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { authClient } from "@/lib/auth-client";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import type { MemberWithUser } from "./member-cell";
import { InviteMemberDialog } from "./invite-member-dialog";
import { MemberCell } from "./member-cell";

export interface OrganizationMembersCardProps {
  organizationId: string;
  currentUserId: string;
  currentUserRole: string;
  className?: string;
}

export function OrganizationMembersCard({
  organizationId,
  currentUserId,
  currentUserRole,
  className,
}: OrganizationMembersCardProps) {
  const [inviteOpen, setInviteOpen] = useState(false);

  const { data: canInvite } = useQuery({
    queryKey: ["org-has-permission-invite", organizationId],
    queryFn: async () => {
      const result = await authClient.organization.hasPermission({
        permissions: { invitation: ["create"] },
        organizationId,
      });
      return result?.data ?? { success: false };
    },
  });

  const { data, refetch } = useQuery({
    queryKey: ["org-members", organizationId],
    queryFn: async () => {
      const result = await authClient.organization.listMembers({
        query: { organizationId },
      });
      if (result.error) throw result.error;
      return result.data ?? { members: [] };
    },
  });

  const members = (data?.members ?? []) as MemberWithUser[];
  const hasInvitePermission = canInvite?.success === true;

  return (
    <>
      <Card className={className}>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Members</CardTitle>
            <CardDescription>
              People who have access to this organization.
            </CardDescription>
          </div>
          {hasInvitePermission && (
            <Button onClick={() => setInviteOpen(true)}>
              <UserPlusIcon className="size-4" />
              Invite member
            </Button>
          )}
        </CardHeader>
        <CardContent className="space-y-2">
          {members.length === 0 ? (
            <p className="text-sm text-muted-foreground">No members yet.</p>
          ) : (
            [...members]
              .sort(
                (a, b) =>
                  new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
              )
              .map((member) => (
                <MemberCell
                  key={member.id}
                  member={member}
                  currentUserId={currentUserId}
                  currentUserRole={currentUserRole}
                  onMemberUpdated={() => refetch()}
                />
              ))
          )}
        </CardContent>
      </Card>
      <InviteMemberDialog
        organizationId={organizationId}
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        onSuccess={() => refetch()}
      />
    </>
  );
}
