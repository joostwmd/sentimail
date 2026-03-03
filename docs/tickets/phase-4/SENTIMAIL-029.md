# SENTIMAIL-029 — Better Auth base schema generation + migration

## Goal

Run `npx better-auth generate` with Drizzle adapter to emit the base auth schema (user, session, account tables). Add the generated schema to `packages/db/schema`, run migrations. This establishes the database foundation for Better Auth before adding the organization plugin.

## Background / Context

- ROADMAP.md Phase 4.2 specifies: Run npx better-auth generate → emit Drizzle schema → add to packages/db/schema → migrate
- Better Auth CLI generates schema compatible with Drizzle ORM
- The organization plugin (SENTIMAIL-030) will add more tables; schema generation will be re-run there
- Depends on SENTIMAIL-028 (auth config with database adapter)

## Tech Stack & Constraints

- Better Auth CLI: `npx better-auth generate` or `npx @better-auth/cli generate`
- Drizzle ORM schema format
- `packages/db` holds all schema and migrations

## Research Step

Before implementing, use Context7 or Better Auth docs to verify:

- `npx better-auth generate` vs `npx @better-auth/cli generate` — correct command
- `--config` flag if auth.ts is not in default locations
- Drizzle output format and how to integrate with existing schema structure

Summarize findings in 3–5 bullet points before proceeding.

## Implementation Plan

1. Run Better Auth schema generation from project root (or apps/server):
   - Ensure auth config points to Drizzle adapter
   - Run `npx better-auth generate` (or equivalent) with Drizzle output
   - Capture generated schema (user, session, account, verification tables)

2. Add or merge generated schema into `packages/db/schema/`:
   - Create `packages/db/schema/auth.ts` (or merge into existing schema file)
   - Ensure no naming conflicts with existing tables
   - Export from schema barrel

3. Run Drizzle migration: `pnpm db:generate` (if needed) and `pnpm db:migrate`

4. Verify: connect to DB, confirm tables exist (user, session, account, etc.)

## Files / Areas to Touch

- `packages/db/schema/auth.ts` or equivalent — generated/auth schema
- `packages/db/schema/index.ts` — export auth schema if separate
- New migration file in `packages/db/drizzle/` or equivalent

## Acceptance Criteria

- Better Auth base tables exist: user, session, account, verification (or equivalent)
- Schema integrated into packages/db without breaking existing migrations
- `pnpm db:migrate` runs successfully
- `pnpm build` passes
- No TypeScript errors in packages/db

## Testing Scope

Manual: run migration on fresh DB, inspect tables via drizzle studio or psql. No automated tests required.

## Boundaries

**✅ Always do without asking:**

- Follow existing Drizzle schema structure in packages/db
- Use parameterized/migration-safe SQL
- Stay within packages/db

**⚠️ Ask before doing:**

- Changing Drizzle config or migration tooling
- Renaming Better Auth default table names

**🚫 Never do:**

- Drop or alter existing non-auth tables
- Commit DB credentials
