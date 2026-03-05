# SENTIMAIL-057 — Templates UI Page & Components

## Goal

Create the `/org/templates` page with a table of synced templates: name, alias, provider badge, active toggle, last synced. Include sync button to trigger `templates.sync`. Follow existing UI patterns from organization members and send-email.

## Background / Context

- Depends on SENTIMAIL-054, SENTIMAIL-055, SENTIMAIL-056
- ROADMAP Phase 7.4
- Follow patterns from [apps/web/src/components/organization/organization-members-card.tsx](apps/web/src/components/organization/organization-members-card.tsx) and [apps/web/src/routes/org/send-email.tsx](apps/web/src/routes/org/send-email.tsx)
- Use shadcn Card, Badge, Button, Switch (for active toggle), Empty (for empty state)

## Tech Stack & Constraints

- TanStack Router, TanStack Query
- tRPC: templates.list, templates.sync, templates.setActive
- shadcn/ui components
- Org from session (same pattern as organization settings)

## Implementation Plan

### 1. Route & layout

1.1. Create `apps/web/src/routes/org/templates.tsx`:
   - `createFileRoute("/org/templates")`
   - Use `Route.useRouteContext()` for session (org route supplies it)
   - Resolve activeOrgId from session (same as organization.tsx)
   - Render TemplatesCard with organizationId

1.2. Add nav link: update [apps/web/src/components/header.tsx](apps/web/src/components/header.tsx) — add `{ to: "/org/templates", label: "Templates" }`

### 2. TemplatesCard component

2.1. Create `apps/web/src/components/templates/templates-card.tsx`:
   - Props: `organizationId: string`
   - useQuery: `trpc.templates.list.queryOptions({ organizationId })` — wait, templates.list takes optional provider, not organizationId. The org is inferred from session on the server. So we call `trpc.templates.list.queryOptions({ provider: undefined })` or with provider filter from UI state.
   - Actually: tRPC runs on server, session is in request. So the server gets org from ctx.session. The client just calls `templates.list({})` or `templates.list({ provider: "resend" })`. No organizationId needed from client.
   - useQuery: `trpc.templates.list.queryOptions({})` — optional provider from local state (e.g. Select filter)
   - useMutation: `trpc.templates.sync.mutationOptions` for sync button
   - Card with CardHeader: title "Templates", description, Sync button
   - CardContent: provider filter (Select), table/list of TemplateCell

2.2. Sync button: onClick → mutation.mutate({}), onSuccess toast, refetch list

### 3. TemplateCell component

3.1. Create `apps/web/src/components/templates/template-cell.tsx`:
   - Props: `template: { id, name, alias, provider, isActive, syncedAt, ... }`, `onActiveChange?: () => void`
   - Layout: flex row, name, alias (if set), Badge for provider, Switch for isActive, formatted syncedAt
   - Switch: useMutation `templates.setActive` with templateId and !template.isActive
   - Display syncedAt as relative time (e.g. "2 hours ago") — use date-fns or native Intl

### 4. Table structure

4.1. Table columns: Name | Alias | Provider | Active | Last synced
4.2. Use shadcn Table or simple div-based list (like MemberCell in organization)
4.3. Empty state: Use the shadcn Empty component. Message: "No templates. Click Sync to fetch from provider." Structure:
   - `npx shadcn@latest add empty` (or manual: see [Empty docs](https://ui.shadcn.com/docs/components/empty))
   - `<Empty>` with `EmptyHeader`, `EmptyMedia variant="icon"`, `EmptyTitle`, `EmptyDescription`, `EmptyContent` containing Sync button
   - Example: `<EmptyTitle>No templates</EmptyTitle>` + `<EmptyDescription>No templates. Click Sync to fetch from provider.</EmptyDescription>` + Sync button in `EmptyContent`

### 5. Provider filter

5.1. Optional Select above table: All providers | resend (for now). Pass to templates.list({ provider: selected })

## Files / Areas to Touch

- `apps/web/src/components/ui/empty.tsx` — new (shadcn Empty component: `npx shadcn@latest add empty`)
- `apps/web/src/routes/org/templates.tsx` — new
- `apps/web/src/components/templates/templates-card.tsx` — new
- `apps/web/src/components/templates/template-cell.tsx` — new
- `apps/web/src/components/header.tsx` — add Templates link
- `apps/web/src/components/templates/index.ts` — barrel export (optional)

## Acceptance Criteria

- `/org/templates` route exists and renders
- Templates link appears in header nav
- Table shows name, alias, provider badge, active toggle, last synced
- Sync button triggers templates.sync, refetches list, shows toast
- Active toggle updates templates.setActive, refetches
- Empty state when no templates
- `pnpm build` succeeds from root

## Testing Scope

- Manual validation
- No automated E2E

## Boundaries

**✅ Always do:**
- Follow OrganizationMembersCard and send-email patterns
- Use tRPC for all template operations

**🚫 Never do:**
- Fetch templates via direct HTTP (use tRPC)
- Add template test button in this ticket (SENTIMAIL-058)
