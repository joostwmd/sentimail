import { useState } from "react";
import { Loader2Icon } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import type { TemplateRow } from "./template-cell";

export interface TestTemplateDialogProps {
  template: TemplateRow;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function TestTemplateDialog({
  template,
  open,
  onOpenChange,
  onSuccess,
}: TestTemplateDialogProps) {
  const [to, setTo] = useState("");
  const [variableValues, setVariableValues] = useState<Record<string, string>>(
    {},
  );

  const variables = Array.isArray(template.variables) ? template.variables : [];

  const mutation = useMutation(
    trpc.templates.sendTest.mutationOptions({
      onSuccess: (result) => {
        if (result.ok) {
          toast.success(
            result.providerMessageId
              ? `Test email sent (ID: ${result.providerMessageId})`
              : "Test email sent",
          );
          setTo("");
          setVariableValues({});
          onSuccess?.();
          onOpenChange(false);
        } else {
          toast.error(result.error ?? "Failed to send test email");
        }
      },
      onError: (err) => {
        toast.error(
          err instanceof Error ? err.message : "Failed to send test email",
        );
      },
    }),
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const filledData = Object.fromEntries(
      Object.entries(variableValues).filter(([, v]) => v.trim() !== ""),
    );

    mutation.mutate({
      templateId: template.id,
      to,
      ...(Object.keys(filledData).length > 0
        ? { templateData: filledData }
        : {}),
    });
  };

  const handleVariableChange = (key: string, value: string) => {
    setVariableValues((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Send test: {template.name}</DialogTitle>
            <DialogDescription>
              Send a test email using this template.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="test-to">To</Label>
              <Input
                id="test-to"
                type="email"
                required
                value={to}
                onChange={(e) => setTo(e.target.value)}
                placeholder="recipient@example.com"
              />
            </div>

            {variables.length > 0 && (
              <div className="space-y-3">
                <Label className="text-sm font-medium">
                  Template variables
                </Label>
                {variables.map((v) => (
                  <div key={v.key} className="space-y-1">
                    <Label htmlFor={`var-${v.key}`} className="text-sm">
                      {v.key}
                    </Label>
                    <Input
                      id={`var-${v.key}`}
                      value={variableValues[v.key] ?? ""}
                      onChange={(e) =>
                        handleVariableChange(v.key, e.target.value)
                      }
                      placeholder={
                        v.fallbackValue != null ? String(v.fallbackValue) : ""
                      }
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={mutation.isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={!to || mutation.isPending}>
              {mutation.isPending && (
                <Loader2Icon className="size-4 animate-spin" />
              )}
              Send test
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
