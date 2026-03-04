import { TrashIcon } from "lucide-react";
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

import { DeleteOrganizationDialog } from "./delete-organization-dialog";

export interface DeleteOrganizationCardProps {
  organizationId: string;
  organizationName: string;
  className?: string;
}

export function DeleteOrganizationCard({
  organizationId,
  organizationName,
  className,
}: DeleteOrganizationCardProps) {
  const [dialogOpen, setDialogOpen] = useState(false);

  const { data: hasPermission } = useQuery({
    queryKey: ["org-has-permission-delete", organizationId],
    queryFn: async () => {
      const result = await authClient.organization.hasPermission({
        permissions: { organization: ["delete"] },
        organizationId,
      });
      return result?.data ?? { success: false };
    },
  });

  if (hasPermission?.success !== true) {
    return null;
  }

  return (
    <>
      <Card className={className} data-variant="destructive">
        <CardHeader>
          <CardTitle className="text-destructive">Danger zone</CardTitle>
          <CardDescription>
            Permanently delete this organization and all associated data. This action cannot be
            undone.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="destructive" onClick={() => setDialogOpen(true)}>
            <TrashIcon className="size-4" />
            Delete organization
          </Button>
        </CardContent>
      </Card>
      <DeleteOrganizationDialog
        organizationId={organizationId}
        organizationName={organizationName}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
      />
    </>
  );
}
