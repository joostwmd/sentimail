# SENTIMAIL-033 — Bootstrap org + admin from env

## Goal

On API startup, if no organization exists in the database, create the organization and the initial admin user from environment variables. The admin is created via Better Auth server API (bypassing the sign-up hook) and assigned as org owner. This enables first-run setup without any manual DB seeding.

## Background / Context

- ROADMAP.md Phase 4.6 (revised): Env-seeded admin instead of first-user-becomes-admin
- Plan: `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ORG_NAME` — on startup, check if any org exists; if not, create user, create org, add member as owner
- Uses `auth.api.createUser()`, `auth.api.createOrganization()`, `auth.api.addMember()` — all server-side, no HTTP sign-up
- Log clearly when bootstrap runs; skip entirely if org already exists

## Tech Stack & Constraints

- Better Auth server API (requires request context or internal adapter)
- Must run after DB is connected and auth is initialized
- Idempotent: safe to run on every startup; only acts when no org exists

## Research Step

Before implementing, use Context7 or Better Auth docs to verify:

- `auth.api.createUser()` — params: email, password, name
- `auth.api.createOrganization()` — params: name, slug, userId
- `auth.api.addMember()` — params: userId, organizationId, role
- How to call these without session (server-side bootstrap)
- Organization table name and slug requirement

Summarize findings in 3–5 bullet points before proceeding.

## Implementation Plan

1. Add env vars to `apps/server` and `.env.example`:
   - `ADMIN_EMAIL` — email for bootstrap admin
   - `ADMIN_PASSWORD` — password for bootstrap admin
   - `ORG_NAME` — display name for the organization (slug can be derived, e.g. `org-name` → `org-name`)

2. Create `apps/server/src/bootstrap.ts`:
   - Export async `bootstrapOrgAndAdmin()`:
     - Query DB (or use Better Auth adapter) to check if any organization exists
     - If exists: log "Bootstrap skipped — org already exists", return
     - If not: validate ADMIN_EMAIL, ADMIN_PASSWORD, ORG_NAME are set; else log warning and return
     - Call auth API to create user with ADMIN_EMAIL, ADMIN_PASSWORD
     - Create organization with ORG_NAME, slug from ORG_NAME
     - Add user as member with role `owner`
     - Log "Bootstrap complete: org and admin created"

3. Call `bootstrapOrgAndAdmin()` from `apps/server/src/index.ts` after server starts (or before, after DB connect) — ensure it runs once at startup

4. Handle errors: if createUser fails (e.g. user already exists), log and skip org creation to avoid duplicate

## Files / Areas to Touch

- `apps/server/src/bootstrap.ts` — new file
- `apps/server/src/index.ts` — call bootstrap at startup
- `.env.example` — ADMIN_EMAIL, ADMIN_PASSWORD, ORG_NAME

## Acceptance Criteria

- On first run (no org): org and admin created; admin can sign in with ADMIN_EMAIL/ADMIN_PASSWORD
- On subsequent runs: bootstrap skipped, no duplicate org or user
- Env vars documented
- Clear logging for bootstrap success/skip
- `pnpm build` passes

## Testing Scope

Manual: fresh DB, set env, start server — verify org and admin exist. Restart — verify no duplicate. Integration test acceptable.

## Boundaries

**✅ Always do without asking:**

- Derive slug from ORG_NAME (slugify, e.g. lowercase, replace spaces with hyphens)
- Stay within listed files
- Idempotent behaviour

**⚠️ Ask before doing:**

- Supporting multiple orgs at bootstrap (out of scope — single org)
- Sending verification email to admin (explicitly skipped — bootstrap bypasses verification)

**🚫 Never do:**

- Commit ADMIN_PASSWORD or real credentials
- Create admin without validating env vars are set
