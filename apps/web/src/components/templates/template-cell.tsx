import { useState } from "react";
import { useMutation } from "@tanstack/react-query";

import { trpc } from "@/utils/trpc";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";

import { TestTemplateDialog } from "./test-template-dialog";

function formatRelativeTime(date: Date): string {
  const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
  const diffMs = date.getTime() - Date.now();
  const diffSec = Math.round(diffMs / 1000);
  const diffMin = Math.round(diffSec / 60);
  const diffHr = Math.round(diffMin / 60);
  const diffDay = Math.round(diffHr / 24);
  if (Math.abs(diffSec) < 60) return rtf.format(diffSec, "second");
  if (Math.abs(diffMin) < 60) return rtf.format(diffMin, "minute");
  if (Math.abs(diffHr) < 24) return rtf.format(diffHr, "hour");
  if (Math.abs(diffDay) < 30) return rtf.format(diffDay, "day");
  return date.toLocaleDateString();
}

export interface TemplateRow {
  id: string;
  orgId: string;
  provider: string;
  providerTemplateId: string;
  name: string;
  alias: string | null;
  isActive: boolean;
  variables?: Array<{ key: string; type: string; fallbackValue?: string | number | null }> | null;
  createdAt: Date;
  updatedAt: Date;
  syncedAt: Date | null;
}

export interface TemplateCellProps {
  template: TemplateRow;
  onActiveChange?: () => void;
}

export function TemplateCell({ template, onActiveChange }: TemplateCellProps) {
  const [testOpen, setTestOpen] = useState(false);

  const mutation = useMutation(
    trpc.templates.setActive.mutationOptions({
      onSuccess: () => {
        onActiveChange?.();
      },
    }),
  );

  const handleCheckedChange = (checked: boolean) => {
    mutation.mutate({ templateId: template.id, isActive: checked });
  };

  const syncedAtLabel = template.syncedAt
    ? formatRelativeTime(new Date(template.syncedAt))
    : "Never";

  return (
    <>
      <div className="flex items-center justify-between gap-4 rounded-lg border p-3">
        <div className="flex items-center gap-3 flex-wrap">
          <div>
            <p className="font-medium">{template.name}</p>
            {template.alias && (
              <p className="text-sm text-muted-foreground">{template.alias}</p>
            )}
          </div>
          <Badge variant="secondary">{template.provider}</Badge>
          <span className="text-sm text-muted-foreground">
            {syncedAtLabel}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setTestOpen(true)}>
            Test
          </Button>
          <Switch
            checked={template.isActive}
            onCheckedChange={handleCheckedChange}
            disabled={mutation.isPending}
          />
        </div>
      </div>
      <TestTemplateDialog
        template={template}
        open={testOpen}
        onOpenChange={setTestOpen}
      />
    </>
  );
}
