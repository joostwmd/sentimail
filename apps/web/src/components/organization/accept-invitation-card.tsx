import { CheckIcon, Loader2Icon, XIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";

import { authClient } from "@/lib/auth-client";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const ROLE_LABELS: Record<string, string> = {
  owner: "Owner",
  admin: "Admin",
  member: "Member",
};

function getInvitationIdFromUrl(): string | null {
  return new URLSearchParams(typeof window !== "undefined" ? window.location.search : "").get(
    "invitationId"
  );
}

export interface AcceptInvitationCardProps {
  className?: string;
}

export function AcceptInvitationCard({ className }: AcceptInvitationCardProps) {
  const navigate = useNavigate();
  const invitationId = getInvitationIdFromUrl();

  const [isAccepting, setIsAccepting] = useState(false);
  const [isRejecting, setIsRejecting] = useState(false);

  const { data: invitation, isPending: invitationPending } = useQuery({
    queryKey: ["invitation", invitationId ?? ""],
    queryFn: async () => {
      if (!invitationId) return null;
      const result = await authClient.organization.getInvitation({
        query: { id: invitationId },
      });
      if (result.error) throw result.error;
      return result.data;
    },
    enabled: !!invitationId,
  });

  useEffect(() => {
    if (!invitationId) {
      console.log("Invitation not found");
      toast.error("Invitation not found");
      //navigate({ to: "/login" });
      return;
    }
  }, [invitationId, navigate]);

  useEffect(() => {
    if (invitationPending || !invitationId) return;
    if (!invitation) {
      toast.error("Invitation not found");
      navigate({ to: "/login" });
      return;
    }
    if (invitation.status !== "pending") {
      toast.error("Invitation not found");
      navigate({ to: "/login" });
      return;
    }
    if (new Date(invitation.expiresAt) < new Date()) {
      toast.error("Invitation expired");
      navigate({ to: "/login" });
      return;
    }
  }, [invitation, invitationPending, invitationId, navigate]);

  async function handleAccept() {
    if (!invitationId) return;
    setIsAccepting(true);
    try {
      await authClient.organization.acceptInvitation({
        invitationId,
        fetchOptions: { throw: true },
      });
      toast.success("Invitation accepted");
      navigate({ to: "/org/dashboard" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to accept invitation");
      setIsAccepting(false);
    }
  }

  async function handleReject() {
    if (!invitationId) return;
    setIsRejecting(true);
    try {
      await authClient.organization.rejectInvitation({
        invitationId,
        fetchOptions: { throw: true },
      });
      toast.success("Invitation rejected");
      navigate({ to: "/login" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to reject invitation");
      setIsRejecting(false);
    }
  }

  if (!invitationId) {
    return null;
  }

  if (invitationPending || !invitation) {
    return (
      <Card className={className}>
        <CardHeader>
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-64" />
        </CardHeader>
        <CardContent className="space-y-4">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-24" />
        </CardContent>
      </Card>
    );
  }

  const roleLabel = invitation.role ? ROLE_LABELS[invitation.role] ?? invitation.role : "Member";
  const isProcessing = isAccepting || isRejecting;

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>Accept invitation</CardTitle>
        <CardDescription>
          You have been invited to join an organization with the role of{" "}
          <strong>{roleLabel}</strong>.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <p className="text-sm text-muted-foreground">
          Would you like to accept or reject this invitation?
        </p>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={handleReject}
            disabled={isProcessing}
          >
            {isRejecting ? (
              <Loader2Icon className="size-4 animate-spin" />
            ) : (
              <XIcon className="size-4" />
            )}
            Reject
          </Button>
          <Button onClick={handleAccept} disabled={isProcessing}>
            {isAccepting ? (
              <Loader2Icon className="size-4 animate-spin" />
            ) : (
              <CheckIcon className="size-4" />
            )}
            Accept
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
