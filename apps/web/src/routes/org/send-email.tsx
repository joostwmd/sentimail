import { createFileRoute } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const Route = createFileRoute("/org/send-email")({
  component: SendEmailPage,
});

function SendEmailPage() {
  const [provider, setProvider] = useState<string>("resend");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");

  const mutation = useMutation(
    trpc.gateway.sendTestEmail.mutationOptions({
      onSuccess: (result) => {
        if (result.ok && result.providerMessageId) {
          toast.success(`Email sent. Provider message ID: ${result.providerMessageId}`);
        } else {
          toast.success("Email sent.");
        }
      },
      onError: (error) => {
        toast.error(error.message ?? "Failed to send email");
      },
    }),
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const toEmails = to
      .split(/[,;\s]+/)
      .map((e) => e.trim())
      .filter(Boolean);
    if (!toEmails.length) {
      toast.error("Please enter at least one recipient");
      return;
    }
    if (!from.trim()) {
      toast.error("Please enter sender address");
      return;
    }
    mutation.mutate({
      provider: provider as "resend",
      from: from.trim(),
      to: toEmails,
      subject: subject.trim() || undefined,
      html: body.trim() || undefined,
    });
  };

  return (
    <div className="container mx-auto max-w-2xl space-y-8 px-4 py-8">
      <div>
        <h1 className="text-2xl font-bold">Send test email</h1>
        <p className="text-muted-foreground">
          Send a test email through the gateway. Select a provider and fill in the form.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Email</CardTitle>
          <CardDescription>
            Message will be sent via the selected provider.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="provider">Provider</Label>
              <Select
                value={provider}
                onValueChange={setProvider}
                name="provider"
              >
                <SelectTrigger id="provider" className="w-full">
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
            </div>

            <div className="space-y-2">
              <Label htmlFor="from">From</Label>
              <Input
                id="from"
                type="email"
                placeholder="noreply@example.com"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="to">To (comma- or space-separated)</Label>
              <Input
                id="to"
                type="text"
                placeholder="user@example.com"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="subject">Subject</Label>
              <Input
                id="subject"
                type="text"
                placeholder="Test email"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="body">Body (HTML)</Label>
              <textarea
                id="body"
                rows={6}
                className="dark:bg-input/30 border-input focus-visible:border-ring focus-visible:ring-ring/50 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 w-full rounded-none border bg-transparent px-2.5 py-1.5 text-xs outline-none focus-visible:ring-1 aria-invalid:ring-1"
                placeholder="<p>Hello world</p>"
                value={body}
                onChange={(e) => setBody(e.target.value)}
              />
            </div>

            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "Sending…" : "Send"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
