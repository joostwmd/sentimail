import { Loader2Icon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { authClient } from "@/lib/auth-client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import type { MemberWithUser } from "./member-cell";

const ROLES = [
  { role: "owner", label: "Owner" },
  { role: "admin", label: "Admin" },
  { role: "member", label: "Member" },
] as const;

export interface UpdateMemberRoleDialogProps {
  member: MemberWithUser;
  currentUserRole: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function UpdateMemberRoleDialog({
  member,
  currentUserRole,
  open,
  onOpenChange,
  onSuccess,
}: UpdateMemberRoleDialogProps) {
  const [selectedRole, setSelectedRole] = useState(member.role);
  const [isUpdating, setIsUpdating] = useState(false);

  const availableRoles = ROLES.filter((r) => {
    if (r.role === "owner") return currentUserRole === "owner";
    return true;
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (selectedRole === member.role) {
      toast.error("Role is the same");
      return;
    }
    setIsUpdating(true);
    try {
      await authClient.organization.updateMemberRole({
        memberId: member.id,
        role: selectedRole,
        organizationId: member.organizationId,
        fetchOptions: { throw: true },
      });
      toast.success("Member role updated");
      onSuccess?.();
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update role");
    } finally {
      setIsUpdating(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Update role</DialogTitle>
            <DialogDescription>
              Change the role for {member.user?.name ?? member.user?.email ?? "this member"}.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Select
              value={selectedRole}
              onValueChange={(value) => setSelectedRole(value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select role" />
              </SelectTrigger>
              <SelectContent>
                {availableRoles.map((r) => (
                  <SelectItem key={r.role} value={r.role}>
                    {r.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isUpdating}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isUpdating}>
              {isUpdating && <Loader2Icon className="size-4 animate-spin" />}
              Update role
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
