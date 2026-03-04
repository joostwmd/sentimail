import { MoreHorizontalIcon, PencilIcon, TrashIcon } from "lucide-react";
import { useState } from "react";

import { authClient } from "@/lib/auth-client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";

import { RemoveMemberDialog } from "./remove-member-dialog";
import { UpdateMemberRoleDialog } from "./update-member-role-dialog";

const ROLE_LABELS: Record<string, string> = {
  owner: "Owner",
  admin: "Admin",
  member: "Member",
};

export type MemberWithUser = {
  id: string;
  organizationId: string;
  userId: string;
  role: string;
  createdAt: Date;
  user?: { id: string; name: string; email: string; image?: string | null } | null;
};

export interface MemberCellProps {
  member: MemberWithUser;
  currentUserId: string;
  currentUserRole: string;
  onMemberUpdated?: () => void;
}

export function MemberCell({
  member,
  currentUserId,
  currentUserRole,
  onMemberUpdated,
}: MemberCellProps) {
  const [updateRoleOpen, setUpdateRoleOpen] = useState(false);
  const [removeOpen, setRemoveOpen] = useState(false);

  const canUpdateRole =
    currentUserRole === "owner" ||
    (currentUserRole === "admin" && member.role !== "owner");
  const canRemove =
    currentUserRole === "owner" ||
    (currentUserRole === "admin" && member.role !== "owner") ||
    (currentUserId === member.userId && member.role !== "owner");

  const name = member.user?.name ?? "Unknown";
  const email = member.user?.email ?? "";
  const initials = name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <>
      <div className="flex items-center justify-between gap-4 rounded-lg border p-3">
        <div className="flex items-center gap-3">
          <Avatar size="sm">
            <AvatarImage src={member.user?.image ?? undefined} />
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
          <div>
            <p className="font-medium">{name}</p>
            <p className="text-sm text-muted-foreground">{email}</p>
          </div>
          <Badge variant="secondary">{ROLE_LABELS[member.role] ?? member.role}</Badge>
        </div>
        {(canUpdateRole || canRemove) && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm">
                <MoreHorizontalIcon className="size-4" />
                <span className="sr-only">Actions</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {canUpdateRole && (
                <DropdownMenuItem onClick={() => setUpdateRoleOpen(true)}>
                  <PencilIcon className="size-4" />
                  Update role
                </DropdownMenuItem>
              )}
              {canRemove && (
                <DropdownMenuItem
                  variant="destructive"
                  onClick={() => setRemoveOpen(true)}
                >
                  <TrashIcon className="size-4" />
                  Remove
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
      <UpdateMemberRoleDialog
        member={member}
        currentUserRole={currentUserRole}
        open={updateRoleOpen}
        onOpenChange={setUpdateRoleOpen}
        onSuccess={onMemberUpdated}
      />
      <RemoveMemberDialog
        member={member}
        open={removeOpen}
        onOpenChange={setRemoveOpen}
        onSuccess={onMemberUpdated}
      />
    </>
  );
}
