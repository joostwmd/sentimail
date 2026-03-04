# SENTIMAIL-034 — Organization UI (members, invitations, accept-invitation)

## Goal

Build `/settings/organization` and `/accept-invitation` routes with a full members table (list, invite, change role, remove), pending invitations list, and accept-invitation card. Components are adapted from better-auth-ui; use `authClient` directly, no AuthUIContext or teams.

## Background / Context

- Depends on SENTIMAIL-030 (organization plugin + RBAC), SENTIMAIL-037 (auth client + _authenticated layout)
- better-auth-ui provides reference implementations at [github.com/better-auth-ui/better-auth-ui](https://github.com/better-auth-ui/better-auth-ui/tree/main/src/components/organization)
- We adapt components to use `authClient` from `@/lib/auth-client` and `useQuery` from React Query; no localization, no teams, no create-org flow

## Tech Stack & Constraints

- `authClient` from `@/lib/auth-client` (Better Auth client with organization plugin)
- `useQuery` from `@tanstack/react-query` for data fetching
- shadcn components: card, dialog, select, form, avatar, badge, dropdown-menu, button
- `sonner` for toasts

## Implementation Plan

1. Create `apps/web/src/components/organization/` directory

2. Implement organization components (adapted from better-auth-ui, English labels only):
   - `organization-members-card.tsx` — card with "Invite member" button (gated on `authClient.organization.hasPermission` for invitation create); renders `MemberCell` per member
   - `member-cell.tsx` — avatar, name, email, role badge, dropdown (Update Role / Remove)
   - `invite-member-dialog.tsx` — email input, role select (owner/admin/member); `authClient.organization.inviteMember()`; invalidate queries on success
   - `update-member-role-dialog.tsx` — role select; `authClient.organization.updateMemberRole()`; owner can assign owner, admin cannot
   - `remove-member-dialog.tsx` — confirm dialog; `authClient.organization.removeMember()`
   - `organization-invitations-card.tsx` — card listing pending invitations; renders `InvitationCell` per invite
   - `invitation-cell.tsx` — invitee email, role badge, "Cancel" button; `authClient.organization.cancelInvitation()`
   - `accept-invitation-card.tsx` — reads `invitationId` from URL search params; Accept/Reject; `acceptInvitation` / `rejectInvitation`; redirect on accept
   - `delete-organization-card.tsx` — danger-zone card; only if `hasPermission({ organization: ["delete"] })`; opens dialog
   - `delete-organization-dialog.tsx` — name-confirmation; `authClient.organization.deleteOrganization()`; redirect on success

3. Create route `src/routes/accept-invitation.tsx` (public):
   - Renders `AcceptInvitationCard`
   - Read `invitationId` from search params; if missing, redirect and toast error

4. Create route `src/routes/_authenticated/settings/organization.tsx` (protected):
   - Composes: `OrganizationMembersCard`, `OrganizationInvitationsCard`, `DeleteOrganizationCard`
   - Needs current org: use `authClient.getSession()` then `authClient.organization.listOrganizations()` or active org from session

## Files / Areas to Touch

- `apps/web/src/components/organization/*.tsx` — all new
- `apps/web/src/routes/accept-invitation.tsx` — new
- `apps/web/src/routes/_authenticated/settings/organization.tsx` — new

## Acceptance Criteria

- `/settings/organization` shows members table with invite button, role badges, update/remove actions
- Pending invitations listed with cancel button
- Delete organization card visible to owner only
- `/accept-invitation?invitationId=...` shows accept/reject card; redirects on action
- All components use `authClient` directly; no AuthUIContext
- `pnpm build` passes

## Testing Scope

Manual: invite member, update role, remove member, cancel invitation, accept/reject invitation, delete org (as owner).

## Boundaries

**✅ Always do without asking:**

- Use authClient and useQuery; stay within apps/web
- Exclude team-related and create-organization components
- Use shadcn components; sonner for toasts

**🚫 Never do:**

- Add AuthUIContext or localization system
- Add team/workspace features
- Add create-organization flow
