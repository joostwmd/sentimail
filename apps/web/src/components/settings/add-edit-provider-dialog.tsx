import { Loader2Icon } from "lucide-react";
import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import z from "zod";

import { SUPPORTED_PROVIDER_OPTIONS } from "@sentimail/shared-types";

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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

export interface ProviderConfigForEdit {
  provider: string;
  defaultFrom: string | null;
  isActive: boolean;
  hasApiKey: boolean;
  hasWebhookSecret: boolean;
}

export interface AddEditProviderDialogProps {
  mode: "add" | "edit";
  existingConfig?: ProviderConfigForEdit | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function AddEditProviderDialog({
  mode,
  existingConfig,
  open,
  onOpenChange,
  onSuccess,
}: AddEditProviderDialogProps) {
  const isEdit = mode === "edit";

  const mutation = useMutation(
    trpc.providerConfig.upsert.mutationOptions({
      onSuccess: () => {
        toast.success(isEdit ? "Provider updated" : "Provider added");
        onSuccess?.();
        onOpenChange(false);
      },
      onError: (err) => {
        toast.error(err.message);
      },
    }),
  );

  const form = useForm({
    defaultValues: {
      provider: existingConfig?.provider ?? "",
      defaultFrom: existingConfig?.defaultFrom ?? "",
      isActive: existingConfig?.isActive ?? true,
      apiKey: "",
      webhookSecret: "",
    },
    onSubmit: async ({ value }) => {
      mutation.mutate({
        provider: value.provider,
        defaultFrom: value.defaultFrom || undefined,
        isActive: value.isActive,
        apiKey: value.apiKey || undefined,
        webhookSecret: value.webhookSecret || undefined,
      });
    },
    validators: {
      onSubmit: z.object({
        provider: z.string().min(1, "Provider is required"),
        defaultFrom: z.string().email("Invalid email").optional().or(z.literal("")),
        isActive: z.boolean(),
        apiKey: isEdit
          ? z.string().optional()
          : z.string().min(1, "API key is required when adding a provider"),
        webhookSecret: isEdit
          ? z.string().optional()
          : z.string().min(1, "Webhook secret is required when adding a provider"),
      }),
    },
  });

  const apiKeyPlaceholder =
    isEdit && existingConfig?.hasApiKey ? "Key configured (leave blank to keep)" : "API key";
  const webhookSecretPlaceholder =
    isEdit && existingConfig?.hasWebhookSecret
      ? "Secret configured (leave blank to keep)"
      : "Webhook secret";

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) form.reset();
    onOpenChange(nextOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            form.handleSubmit();
          }}
        >
          <DialogHeader>
            <DialogTitle>{isEdit ? "Edit provider" : "Add provider"}</DialogTitle>
            <DialogDescription>
              {isEdit
                ? "Update the provider configuration. Leave API key and webhook secret blank to keep existing values."
                : "Configure a new email provider with API key and webhook secret."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <form.Field name="provider">
              {(field) => (
                <div className="space-y-2">
                  <Label htmlFor="provider">Provider</Label>
                  <Select
                    value={field.state.value}
                    onValueChange={field.handleChange}
                    disabled={isEdit}
                  >
                    <SelectTrigger id="provider">
                      <SelectValue placeholder="Select provider" />
                    </SelectTrigger>
                    <SelectContent>
                      {SUPPORTED_PROVIDER_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {field.state.meta.errors.map((err) => (
                    <p key={err} className="text-sm text-destructive">
                      {err}
                    </p>
                  ))}
                </div>
              )}
            </form.Field>
            <form.Field name="defaultFrom">
              {(field) => (
                <div className="space-y-2">
                  <Label htmlFor="defaultFrom">Default from (email)</Label>
                  <Input
                    id="defaultFrom"
                    type="email"
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    placeholder="noreply@example.com"
                  />
                  {field.state.meta.errors.map((err) => (
                    <p key={err} className="text-sm text-destructive">
                      {err}
                    </p>
                  ))}
                </div>
              )}
            </form.Field>
            <form.Field name="isActive">
              {(field) => (
                <div className="flex items-center gap-2">
                  <Switch
                    id="isActive"
                    checked={field.state.value}
                    onCheckedChange={field.handleChange}
                  />
                  <Label htmlFor="isActive">Active</Label>
                </div>
              )}
            </form.Field>
            <form.Field name="apiKey">
              {(field) => (
                <div className="space-y-2">
                  <Label htmlFor="apiKey">API key</Label>
                  <Input
                    id="apiKey"
                    type="password"
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    placeholder={apiKeyPlaceholder}
                    autoComplete="new-password"
                  />
                  {field.state.meta.errors.map((err) => (
                    <p key={err} className="text-sm text-destructive">
                      {err}
                    </p>
                  ))}
                </div>
              )}
            </form.Field>
            <form.Field name="webhookSecret">
              {(field) => (
                <div className="space-y-2">
                  <Label htmlFor="webhookSecret">Webhook secret</Label>
                  <Input
                    id="webhookSecret"
                    type="password"
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    placeholder={webhookSecretPlaceholder}
                    autoComplete="new-password"
                  />
                  {field.state.meta.errors.map((err) => (
                    <p key={err} className="text-sm text-destructive">
                      {err}
                    </p>
                  ))}
                </div>
              )}
            </form.Field>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={mutation.isPending}
            >
              Cancel
            </Button>
            <form.Subscribe>
              {(state) => (
                <Button
                  type="submit"
                  disabled={!state.canSubmit || state.isSubmitting || mutation.isPending}
                >
                  {(state.isSubmitting || mutation.isPending) && (
                    <Loader2Icon className="size-4 animate-spin" />
                  )}
                  {isEdit ? "Save" : "Add provider"}
                </Button>
              )}
            </form.Subscribe>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
