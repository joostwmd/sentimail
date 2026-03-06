import { CheckIcon, MoreHorizontalIcon, PencilIcon, PlusIcon, TrashIcon, XIcon } from "lucide-react";
import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";

import { trpc } from "@/utils/trpc";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";

import { AddEditProviderDialog } from "./add-edit-provider-dialog";
import { RemoveProviderDialog } from "./remove-provider-dialog";

export interface ProviderConfigRow {
  id: string;
  orgId: string;
  provider: string;
  defaultFrom: string | null;
  isActive: boolean;
  hasApiKey: boolean;
  hasWebhookSecret: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProviderConfigListProps {
  organizationId: string;
}

export function ProviderConfigList({ organizationId }: ProviderConfigListProps) {
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [editConfig, setEditConfig] = useState<ProviderConfigRow | null>(null);
  const [removeProvider, setRemoveProvider] = useState<string | null>(null);

  const { data: configs = [], refetch } = useQuery(
    trpc.providerConfig.list.queryOptions(),
  );

  const upsertMutation = useMutation(
    trpc.providerConfig.upsert.mutationOptions({
      onSuccess: () => refetch(),
      onError: (err) => {
        toast.error(err.message);
      },
    }),
  );

  const handleIsActiveChange = (provider: string, checked: boolean) => {
    upsertMutation.mutate({ provider, isActive: checked });
  };

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Providers</CardTitle>
            <CardDescription>
              Configure email providers with API keys and webhook secrets.
            </CardDescription>
          </div>
          <Button onClick={() => setAddDialogOpen(true)}>
            <PlusIcon className="size-4" />
            Add provider
          </Button>
        </CardHeader>
        <CardContent className="space-y-2">
          {configs.length === 0 ? (
            <p className="text-sm text-muted-foreground">No providers configured yet.</p>
          ) : (
            configs.map((config) => (
              <ProviderConfigRow
                key={config.id}
                config={config}
                onIsActiveChange={(checked) => handleIsActiveChange(config.provider, checked)}
                onEdit={() => setEditConfig(config)}
                onRemove={() => setRemoveProvider(config.provider)}
                isUpdating={upsertMutation.isPending}
              />
            ))
          )}
        </CardContent>
      </Card>

      <AddEditProviderDialog
        mode="add"
        open={addDialogOpen}
        onOpenChange={setAddDialogOpen}
        onSuccess={() => refetch()}
      />

      <AddEditProviderDialog
        key={editConfig?.provider ?? "edit"}
        mode="edit"
        existingConfig={editConfig}
        open={!!editConfig}
        onOpenChange={(open) => !open && setEditConfig(null)}
        onSuccess={() => {
          refetch();
          setEditConfig(null);
        }}
      />

      <RemoveProviderDialog
        provider={removeProvider ?? ""}
        open={!!removeProvider}
        onOpenChange={(open) => !open && setRemoveProvider(null)}
        onSuccess={() => {
          refetch();
          setRemoveProvider(null);
        }}
      />
    </>
  );
}

function ProviderConfigRow({
  config,
  onIsActiveChange,
  onEdit,
  onRemove,
  isUpdating,
}: {
  config: ProviderConfigRow;
  onIsActiveChange: (checked: boolean) => void;
  onEdit: () => void;
  onRemove: () => void;
  isUpdating: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-lg border p-3">
      <div className="flex items-center gap-3 flex-wrap">
        <Badge variant="secondary">{config.provider}</Badge>
        <span className="text-sm text-muted-foreground">
          {config.defaultFrom ?? "—"}
        </span>
        <span className="flex items-center gap-1 text-sm text-muted-foreground">
          {config.hasApiKey ? (
            <CheckIcon className="size-4 text-green-600" />
          ) : (
            <XIcon className="size-4 text-muted-foreground" />
          )}
          API key
        </span>
        <span className="flex items-center gap-1 text-sm text-muted-foreground">
          {config.hasWebhookSecret ? (
            <CheckIcon className="size-4 text-green-600" />
          ) : (
            <XIcon className="size-4 text-muted-foreground" />
          )}
          Webhook
        </span>
      </div>
      <div className="flex items-center gap-2">
        <Switch
          checked={config.isActive}
          onCheckedChange={onIsActiveChange}
          disabled={isUpdating}
        />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm">
              <MoreHorizontalIcon className="size-4" />
              <span className="sr-only">Actions</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={onEdit}>
              <PencilIcon className="size-4" />
              Edit
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onClick={onRemove}>
              <TrashIcon className="size-4" />
              Remove
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
