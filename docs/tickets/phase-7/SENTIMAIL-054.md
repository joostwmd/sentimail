# SENTIMAIL-054 — Templates Table & tRPC Database Context

## Goal

Add the `templates` table to the database schema for storing synced provider templates, and ensure tRPC has database access. Supports Phase 7 (Template Management). Single-tenant: `org_id` is required, FK to organization.

## Background / Context

- ROADMAP Phase 7.1: Add templates table
- Template sync (SENTIMAIL-055) and list/setActive (SENTIMAIL-056) will query and mutate this table
- Current tRPC context in [packages/api/src/context.ts](packages/api/src/context.ts) has only `session` — template operations need `db`
- Follow schema patterns from [packages/db/src/schema/sent-emails.ts](packages/db/src/schema/sent-emails.ts) and [packages/db/src/schema/provider-configs.ts](packages/db/src/schema/provider-configs.ts)

## Tech Stack & Constraints

- Drizzle ORM in `packages/db`
- PostgreSQL
- `org_id` required, FK to organization (Better Auth schema)
- Unique constraint on `(org_id, provider, provider_template_id)` for upsert logic
- `pnpm db:generate` for migration

## Implementation Plan

### 1. Schema

1.1. Create `packages/db/src/schema/templates.ts`:

- `id` (uuid, PK, defaultRandom)
- `orgId` (text, notNull, FK → organization.id, onDelete: cascade)
- `provider` (text, notNull)
- `providerTemplateId` (text, notNull)
- `name` (text, notNull)
- `alias` (text, nullable)
- `isActive` (boolean, notNull, default true)
- `createdAt` (timestamp, notNull, defaultNow)
- `updatedAt` (timestamp, notNull, defaultNow, $onUpdate)
- `syncedAt` (timestamp, notNull, defaultNow) — when template was last synced from provider
- Unique index on `(org_id, provider, provider_template_id)`
- Index on `(org_id, provider)` for list queries

1.2. Export `templates` and `templateRelations` from `packages/db/src/schema/index.ts`

1.3. Add relations: `organization` (one) from templates

1.4. Run `pnpm db:generate` in packages/db

### 2. tRPC context

2.1. Update [packages/api/src/context.ts](packages/api/src/context.ts):

- Import `db` from `@sentimail/db`
- Add `db` to the returned context object (alongside `session`)
- Export type `Context` remains the inferred return type

2.2. Ensure procedures that need db receive it via `ctx.db` — no changes to existing routers in this ticket

## Files / Areas to Touch

- `packages/db/src/schema/templates.ts` — new
- `packages/db/src/schema/index.ts` — export
- `packages/db/src/migrations/` — generated migration
- `packages/api/src/context.ts` — add db to context

## Acceptance Criteria

- `templates` table exists with all columns
- `org_id` required, FK to organization with onDelete cascade
- Unique index on (org_id, provider, provider_template_id)
- Index on (org_id, provider)
- tRPC context includes `db` property
- Migration generated and applicable
- `pnpm build` succeeds from root

## Testing Scope

- Manual verification via db:studio
- No unit tests required for schema

## Boundaries

**✅ Always do:** Follow existing schema patterns, org_id FK to organization

**⚠️ Ask before doing:** Changing column types or adding columns

**🚫 Never do:** Implement template sync, list, or setActive logic (SENTIMAIL-055, SENTIMAIL-056)
