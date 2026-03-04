# SENTIMAIL-037 — Auth client + protected routes in web

## Goal

Create the Better Auth client in `apps/web` with the organization plugin and custom RBAC. Add sign-in and sign-up pages, and an auth guard using a TanStack Router pathless layout route that redirects unauthenticated users to sign-in. All dashboard routes require a session; sign-in and sign-up are public.

## Background / Context

- ROADMAP.md Phase 4.7 specifies: Auth client in apps/web, sign-in/sign-up pages, auth guard on all routes
- Client must use `organizationClient({ ac, roles })` — imports from `@sentimail/permissions`
- Sign-up page is shown only when arriving via invite link; pre-fill email from token/query param when available
- Auth guard uses TanStack Router `_authenticated` pathless layout — session check in `beforeLoad`, all protected routes live under `_authenticated/` directory

## Tech Stack & Constraints

- `better-auth/client` or `better-auth/react`
- `organizationClient` from `better-auth/client/plugins`
- `@sentimail/permissions` for ac and roles
- TanStack Router file-based routing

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

2. Add sign-in page route:
   - Form: email, password
   - On submit: `authClient.signIn.email({ email, password })`
   - Redirect to dashboard on success; show error on failure

3. Add sign-up page route:
   - Read `invitationId` and optionally `email` from query params (invite link format)
   - Pre-fill email when present
   - Form: email, password, name
   - On submit: `authClient.signUp.email(...)` then if invitationId, `authClient.organization.acceptInvitation({ invitationId })`
   - Redirect to dashboard on success

4. Create pathless layout route `src/routes/_authenticated.tsx`:
   - `beforeLoad`: `authClient.getSession()` — if no session, `redirect({ to: "/login" })`
   - `component`: render `<Outlet />` (no wrapper UI)
   - The `_` prefix makes it pathless — URL paths of children are unchanged

5. Move all protected routes into `src/routes/_authenticated/` directory (e.g. `dashboard.tsx` → `_authenticated/dashboard.tsx`)
   - Remove per-route `beforeLoad` auth checks — layout handles it
   - Sign-in and sign-up remain at root level (public)

## Files / Areas to Touch

- `apps/web/src/lib/auth-client.ts` — new
- `apps/web/src/routes/login.tsx` — sign-in/sign-up forms (or split into sign-in.tsx, sign-up.tsx)
- `apps/web/src/routes/_authenticated.tsx` — new layout route (auth guard)
- `apps/web/src/routes/_authenticated/dashboard.tsx` — move from routes/dashboard.tsx, remove beforeLoad
- `apps/web` — router structure

## Acceptance Criteria

- Auth client created with organization plugin and custom roles
- Sign-in page works — user can sign in with email/password
- Sign-up page works — pre-fills email from invite link; accepts invitation after sign-up when invitationId present
- Unauthenticated access to protected routes redirects to sign-in (via `_authenticated` layout beforeLoad)
- Sign-in and sign-up pages are accessible without session
- `pnpm build` passes

## Testing Scope

Manual: sign in with bootstrap admin; sign up via invite link flow; attempt to access dashboard without session (redirect). Unit tests for auth guard logic acceptable.

## Boundaries

**✅ Always do without asking:**

- Import ac, roles from @sentimail/permissions
- Use pathless layout route for auth guard (not per-route beforeLoad or wrapper component)
- Protect all routes except sign-in and sign-up
- Stay within apps/web

**⚠️ Ask before doing:**

- Adding OAuth providers (out of scope for Phase 4)
- Changing route structure beyond _authenticated layout

**🚫 Never do:**

- Duplicate permissions in web — use @sentimail/permissions
- Skip auth guard on dashboard routes
- Use auth-guard wrapper component instead of layout route
