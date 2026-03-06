# SENTIMAIL-064 — /org/settings/providers UI

## Goal

Build the provider configuration page at `/org/settings/providers` with list of configs, add/edit dialog, remove dialog, and masked secrets. Admin can add providers (API key, webhook secret, default_from, is_active), edit, and remove.

## Background / Context

- Depends on SENTIMAIL-063 (providerConfig tRPC router)
- Follow patterns from [organization.tsx](../../../apps/web/src/routes/org/settings/organization.tsx)
- Dialog pattern: [invite-member-dialog.tsx](../../../apps/web/src/components/organization/invite-member-dialog.tsx)
- Delete pattern: [delete-organization-dialog.tsx](../../../apps/web/src/components/organization/delete-organization-dialog.tsx)
- SUPPORTED_PROVIDER_OPTIONS from [packages/shared-types](../../../packages/shared-types)

## Tech Stack & Constraints

- TanStack Router, tRPC, TanStack Form + Zod
- shadcn: Card, Dialog, Input, Label, Select, Button, Switch, Badge, Sonner
- Route: `/org/settings/providers` (under org, inherits auth)

## Implementation Plan

### 1. Route

1.1. Create `apps/web/src/routes/org/settings/providers.tsx`
1.2. Add nav link in header: `{ to: "/org/settings/providers", label: "Providers" }`

### 2. Page Structure

2.1. Container: `container mx-auto max-w-2xl space-y-8 px-4 py-8`
2.2. Heading: "Provider configuration"

### 3. ProviderConfigList (Card)

3.1. useQuery with trpc.providerConfig.list
3.2. Table/list: provider badge, default_from, is_active (Switch), hasApiKey (checkmark/X), hasWebhookSecret (checkmark/X)
3.3. "Add provider" button opens AddEditProviderDialog
3.4. Each row: Edit and Remove actions

### 4. AddEditProviderDialog

4.1. Form: provider Select (SUPPORTED_PROVIDER_OPTIONS), defaultFrom Input, isActive Switch, apiKey password Input, webhookSecret password Input
4.2. When editing and hasApiKey: placeholder "Key configured" (user can leave blank to keep, or enter new to rotate)
4.3. On submit: trpc.providerConfig.upsert
4.4. Success: toast, close dialog, refetch list

### 5. RemoveProviderDialog

5.1. Confirmation dialog (pattern from delete-organization-dialog)
5.2. On confirm: trpc.providerConfig.remove
5.3. Success: toast, close, refetch

## Files / Areas to Touch

- `apps/web/src/routes/org/settings/providers.tsx` — new
- `apps/web/src/components/header.tsx` — add Providers link
- Optionally: `apps/web/src/components/settings/provider-config-list.tsx`, `add-edit-provider-dialog.tsx`, `remove-provider-dialog.tsx` (or inline in route)

## Acceptance Criteria

- Admin can add provider config with API key and webhook secret
- Secrets never displayed in plain text (masked or "configured" indicator)
- Admin can edit (default_from, is_active, rotate keys by entering new values)
- Admin can remove provider config
- Navigation link "Providers" appears in header
- Page auth-guarded (inherits from /org)
- pnpm build succeeds

## Testing Scope

- Manual validation
- Optional: component render tests

## Boundaries

**✅ Always do:** Use SUPPORTED_PROVIDER_OPTIONS, mask secrets, follow existing dialog patterns

**⚠️ Ask before:** Adding shadcn Table if not present

**🚫 Never do:** Display raw API key or webhook secret in UI
