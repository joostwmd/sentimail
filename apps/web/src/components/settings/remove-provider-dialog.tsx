import { Loader2Icon } from "lucide-react";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";

import { trpc } from "@/utils/trpc";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export interface RemoveProviderDialogProps {
  provider: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function RemoveProviderDialog({
  provider,
  open,
  onOpenChange,
  onSuccess,
}: RemoveProviderDialogProps) {
  const mutation = useMutation(
    trpc.providerConfig.remove.mutationOptions({
      onSuccess: () => {
        toast.success("Provider removed");
        onSuccess?.();
        onOpenChange(false);
      },
      onError: (err) => {
        toast.error(err.message);
      },
    }),
  );

  async function handleConfirm() {
    mutation.mutate({ provider });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Remove provider</DialogTitle>
          <DialogDescription>
            Are you sure you want to remove the {provider} provider configuration? This will
            delete the stored API key and webhook secret.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={mutation.isPending}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleConfirm}
            disabled={mutation.isPending}
          >
            {mutation.isPending && <Loader2Icon className="size-4 animate-spin" />}
            Remove
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
