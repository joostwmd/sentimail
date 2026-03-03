# SENTIMAIL-030 — Organization plugin + custom RBAC

## Goal

Enable the Better Auth `organization()` plugin and define custom RBAC using `createAccessControl` from `better-auth/plugins/access`. Implement the default owner, admin, and member roles with Sentimail-specific resources so the setup is extensible later. Create a shared `packages/permissions` package that both server and web can import.

## Background / Context

- ROADMAP.md Phase 4.3 specifies: Enable organization() plugin → re-run schema generation → migrate
- Plan: Use custom RBAC instead of default org roles — define resources explicitly for future extensibility
- Resources: `organization` (update, delete), `member` (create, update, delete, deleteAny), `invitation` (create, cancel, delete), `providerConfig` (create, update, delete, read), `template` (create, update, delete, read, sync)
- Roles: owner (full), admin (all except org delete / owner change), member (read-only on these resources)
- `packages/permissions` is pre-approved by user for shared import

## Tech Stack & Constraints

- `better-auth/plugins/organization`
- `better-auth/plugins/access` — `createAccessControl`, `defaultStatements`, `adminAc` for merging defaults
- Both server and client must receive `ac` and `roles` — client plugin needs them for `hasPermission`, `checkRolePermission`

## Research Step

Before implementing, use Context7 or Better Auth organization docs to verify:

- `createAccessControl(statement)` — statement shape with `as const`
- `ac.newRole({ resource: ["action", ...] })` — role creation
- Merging with `defaultStatements` and `adminAc.statements` for org/member/invitation defaults
- Passing `ac` and `roles` to both `organization()` and `organizationClient()`

Summarize findings in 3–5 bullet points before proceeding.

## Implementation Plan

1. Create `packages/permissions` package:
   - `package.json`: name `@sentimail/permissions`, dependency on `better-auth`
   - `src/index.ts`: import `createAccessControl`, `defaultStatements`, `adminAc` from `better-auth/plugins/access` and `better-auth/plugins/organization/access`
   - Define statement: merge `defaultStatements` with Sentimail resources (`providerConfig`, `template` with actions)
   - Create `ac = createAccessControl(statement)`
   - Define `member`, `admin`, `owner` via `ac.newRole()` — owner gets all, admin gets all except org delete, member gets read-only
   - Export `ac`, `owner`, `admin`, `member`

2. Add `packages/permissions` to pnpm workspace if not auto-included

3. Update `apps/server/src/auth.ts`:
   - Import `ac`, `owner`, `admin`, `member` from `@sentimail/permissions`
   - Add `organization({ ac, roles: { owner, admin, member } })` to plugins array
   - Re-run `npx better-auth generate` — capture new org-related tables (organization, member, invitation, etc.)

4. Add generated organization schema to `packages/db/schema/`, run migration

5. Run `pnpm install`, `pnpm build` — must pass

## Files / Areas to Touch

- `packages/permissions/package.json` — new package
- `packages/permissions/src/index.ts` — access control + roles
- `packages/permissions/tsconfig.json` — extend shared config
- `apps/server/src/auth.ts` — add organization plugin with ac, roles
- `packages/db/schema/` — org tables from generate
- New migration file

## Acceptance Criteria

- `packages/permissions` exists and exports `ac`, `owner`, `admin`, `member`
- Organization plugin enabled with custom roles
- Org-related tables migrated (organization, member, invitation, etc.)
- `pnpm build` passes
- No TypeScript errors
- `apps/web` can import from `@sentimail/permissions` (SENTIMAIL-036 will consume this)

## Testing Scope

Manual: verify schema generation and migration. Full RBAC checks exercised in SENTIMAIL-036 (auth client).

## Boundaries

**✅ Always do without asking:**

- Create `packages/permissions` as approved
- Use `defaultStatements` merge for org/member/invitation
- Stay within listed files

**⚠️ Ask before doing:**

- Adding new resources or roles beyond owner/admin/member
- Changing default role permission mappings

**🚫 Never do:**

- Import provider packages in permissions
- Duplicate permissions logic in both server and web (use shared package)
