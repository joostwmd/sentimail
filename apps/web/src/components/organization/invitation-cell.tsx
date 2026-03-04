import { Loader2Icon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { authClient } from "@/lib/auth-client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const ROLE_LABELS: Record<string, string> = {
  owner: "Owner",
  admin: "Admin",
  member: "Member",
};

export type InvitationWithDetails = {
  id: string;
  organizationId: string;
  email: string;
  role: string | null;
  status: string;
  expiresAt: Date;
  createdAt: Date;
};

export interface InvitationCellProps {
  invitation: InvitationWithDetails;
  onCancelled?: () => void;
}

export function InvitationCell({ invitation, onCancelled }: InvitationCellProps) {
  const [isCancelling, setIsCancelling] = useState(false);

  async function handleCancel() {
    setIsCancelling(true);
    try {
      await authClient.organization.cancelInvitation({
        invitationId: invitation.id,
        fetchOptions: { throw: true },
      });
      toast.success("Invitation cancelled");
      onCancelled?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to cancel invitation");
    } finally {
      setIsCancelling(false);
    }
  }

  const roleLabel = invitation.role ? ROLE_LABELS[invitation.role] ?? invitation.role : "Member";

  return (
    <div className="flex items-center justify-between gap-4 rounded-lg border p-3">
      <div className="flex items-center gap-3">
        <p className="font-medium">{invitation.email}</p>
        <Badge variant="secondary">{roleLabel}</Badge>
      </div>
      <Button
        variant="outline"
        size="sm"
        onClick={handleCancel}
        disabled={isCancelling}
      >
        {isCancelling && <Loader2Icon className="size-4 animate-spin" />}
        Cancel
      </Button>
    </div>
  );
}
