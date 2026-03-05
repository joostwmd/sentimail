import { RefreshCwIcon } from "lucide-react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { SUPPORTED_PROVIDER_OPTIONS } from "@sentimail/shared-types";

import { trpc } from "@/utils/trpc";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import type { TemplateRow } from "./template-cell";
import { TemplateCell } from "./template-cell";

export interface TemplatesCardProps {
  organizationId: string;
  className?: string;
}

const PROVIDER_FILTER_OPTIONS = [
  { value: "all", label: "All providers" },
  ...SUPPORTED_PROVIDER_OPTIONS.map((o) => ({ value: o.value, label: o.label })),
];

export function TemplatesCard({
  organizationId,
  className,
}: TemplatesCardProps) {
  const [providerFilter, setProviderFilter] = useState<string>("all");

  const { data: templates = [], refetch } = useQuery(
    trpc.templates.list.queryOptions({
      provider: providerFilter === "all" ? undefined : providerFilter,
    }),
  );

  const syncMutation = useMutation(
    trpc.templates.sync.mutationOptions({
      onSuccess: (result) => {
        toast.success(
          `Synced ${result.synced} template(s)${result.deleted > 0 ? `, removed ${result.deleted}` : ""}`,
        );
        void refetch();
      },
      onError: (error) => {
        toast.error(error.message ?? "Failed to sync templates");
      },
    }),
  );

  const handleSync = () => {
    syncMutation.mutate({
      provider: providerFilter === "all" ? undefined : providerFilter,
    });
  };

  return (
    <Card className={className}>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Templates</CardTitle>
          <CardDescription>
            Sync templates from your email providers and toggle which are active.
          </CardDescription>
        </div>
        <Button
          onClick={() => handleSync()}
          disabled={syncMutation.isPending}
        >
          <RefreshCwIcon
            className={`size-4 ${syncMutation.isPending ? "animate-spin" : ""}`}
          />
          Sync
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <label htmlFor="provider-filter" className="text-sm font-medium">
            Provider
          </label>
          <Select
            value={providerFilter}
            onValueChange={setProviderFilter}
          >
            <SelectTrigger id="provider-filter" className="w-full max-w-[180px]">
              <SelectValue placeholder="Filter by provider" />
            </SelectTrigger>
            <SelectContent>
              {PROVIDER_FILTER_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {templates.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <RefreshCwIcon />
              </EmptyMedia>
              <EmptyTitle>No templates</EmptyTitle>
              <EmptyDescription>
                No templates. Click Sync to fetch from provider.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button
                onClick={() => handleSync()}
                disabled={syncMutation.isPending}
              >
                <RefreshCwIcon
                  className={`size-4 mr-2 ${syncMutation.isPending ? "animate-spin" : ""}`}
                />
                Sync
              </Button>
            </EmptyContent>
          </Empty>
        ) : (
          <div className="space-y-2">
            {(templates as TemplateRow[]).map((template) => (
              <TemplateCell
                key={template.id}
                template={template}
                onActiveChange={() => void refetch()}
              />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
