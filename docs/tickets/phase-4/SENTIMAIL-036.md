# SENTIMAIL-036 — Auth client + protected routes in web

## Goal

Create the Better Auth client in `apps/web` with the organization plugin and custom RBAC. Add sign-in and sign-up pages, and an auth guard that redirects unauthenticated users to sign-in. All dashboard routes require a session; sign-in and sign-up are public.

## Background / Context

- ROADMAP.md Phase 4.7 specifies: Auth client in apps/web, sign-in/sign-up pages, auth guard on all routes
- Client must use `organizationClient({ ac, roles })` — imports from `@sentimail/permissions`
- Sign-up page is shown only when arriving via invite link; pre-fill email from token/query param when available
- Session provider wraps the app; `useSession` used for auth state

## Tech Stack & Constraints

- `better-auth/client` or `better-auth/react`
- `organizationClient` from `better-auth/client/plugins`
- `@sentimail/permissions` for ac and roles
- React Router or equivalent for routes

## Research Step

Before implementing, use Context7 or Better Auth docs to verify:

- `createAuthClient` — baseURL, plugins array
- `organizationClient({ ac, roles })` — must match server
- `useSession()` — returns `{ data, isPending, error }`
- Sign-in: `signIn.email({ email, password })`
- Sign-up: `signUp.email({ email, password, name })`
- Accept invitation: `organization.acceptInvitation({ invitationId })` — call after sign-up when arriving via invite

Summarize findings in 3–5 bullet points before proceeding.

## Implementation Plan

1. Create `apps/web/src/lib/auth-client.ts`:
   - Import `createAuthClient` from `better-auth/client` (or react)
   - Import `organizationClient` from `better-auth/client/plugins`
   - Import `ac`, `owner`, `admin`, `member` from `@sentimail/permissions`
   - `createAuthClient({ baseURL: "...", plugins: [organizationClient({ ac, roles: { owner, admin, member } })] })`
   - Export client

2. Add sign-in page `apps/web/src/pages/sign-in.tsx` (or equivalent route):
   - Form: email, password
   - On submit: `authClient.signIn.email({ email, password })`
   - Redirect to dashboard on success; show error on failure

3. Add sign-up page `apps/web/src/pages/sign-up.tsx`:
   - Read `invitationId` and optionally `email` from query params (invite link format)
   - Pre-fill email when present
   - Form: email, password, name
   - On submit: `authClient.signUp.email(...)` then if invitationId, `authClient.organization.acceptInvitation({ invitationId })`
   - Redirect to dashboard on success

4. Create auth guard component `apps/web/src/components/auth-guard.tsx`:
   - Uses `useSession()` — if no session and not on sign-in/sign-up route, redirect to sign-in
   - Render children when session exists

5. Wrap app or layout with auth guard (or session provider + guard) so all routes except `/sign-in` and `/sign-up` are protected

## Files / Areas to Touch

- `apps/web/src/lib/auth-client.ts` — new
- `apps/web/src/pages/sign-in.tsx` — new or update
- `apps/web/src/pages/sign-up.tsx` — new or update
- `apps/web/src/components/auth-guard.tsx` — new
- `apps/web` — layout or router to apply guard

## Acceptance Criteria

- Auth client created with organization plugin and custom roles
- Sign-in page works — user can sign in with email/password
- Sign-up page works — pre-fills email from invite link; accepts invitation after sign-up when invitationId present
- Unauthenticated access to protected routes redirects to sign-in
- Sign-in and sign-up pages are accessible without session
- `pnpm build` passes

## Testing Scope

Manual: sign in with bootstrap admin; sign up via invite link flow; attempt to access dashboard without session (redirect). Unit tests for auth guard logic acceptable.

## Boundaries

**✅ Always do without asking:**

- Import ac, roles from @sentimail/permissions
- Protect all routes except sign-in and sign-up
- Stay within apps/web

**⚠️ Ask before doing:**

- Adding OAuth providers (out of scope for Phase 4)
- Changing route structure (follow existing app routing)

**🚫 Never do:**

- Duplicate permissions in web — use @sentimail/permissions
- Skip auth guard on dashboard routes
