# SENTIMAIL-031 — provider_configs table

## Goal

Add the `provider_configs` table via Drizzle schema and migration. This table stores per-organization email provider configuration (Resend, SendGrid, etc.) including API key references (Vault paths) and webhook secrets. One row per org per provider.

## Background / Context

- ROADMAP.md Phase 4.4 specifies: Add provider_configs table: org_id, provider (text, not enum), webhook_secret_ref, api_key_ref, default_from, is_active
- Provider is stored as text (not enum) — supports multiple providers over time without schema changes
- Secrets are stored as vault_ref paths, not raw values (per architectural invariant)
- Depends on organization schema (SENTIMAIL-030) for `org_id` FK

## Tech Stack & Constraints

- Drizzle ORM
- PostgreSQL
- FK to organization table (Better Auth org plugin)

## Implementation Plan

1. Create `packages/db/schema/provider-configs.ts`:
   - `id` — primary key (uuid or text)
   - `org_id` — FK to organization table, not null
   - `provider` — text, not null (e.g. `"resend"`, `"sendgrid"`)
   - `webhook_secret_ref` — text, nullable (vault path for webhook signing secret)
   - `api_key_ref` — text, nullable (vault path for provider API key)
   - `default_from` — text, nullable (default from address for sends)
   - `is_active` — boolean, default true
   - `created_at`, `updated_at` — timestamps
   - Unique constraint on `(org_id, provider)` — one config per provider per org

2. Export from `packages/db/schema/index.ts` (or schema barrel)

3. Run `pnpm db:generate` to emit migration

4. Run `pnpm db:migrate` — verify migration applies

## Files / Areas to Touch

- `packages/db/schema/provider-configs.ts` — new file
- `packages/db/schema/index.ts` — export providerConfigs
- New migration file in `packages/db/drizzle/` or equivalent

## Acceptance Criteria

- `provider_configs` table exists with columns: id, org_id, provider, webhook_secret_ref, api_key_ref, default_from, is_active, created_at, updated_at
- Unique constraint on (org_id, provider)
- FK from org_id to organization table
- `pnpm db:migrate` succeeds
- `pnpm build` passes

## Testing Scope

Manual: run migration, verify table structure. No unit tests required.

## Boundaries

**✅ Always do without asking:**

- Use text for provider, not enum
- Store vault_ref paths only, never raw secrets
- Stay within packages/db

**⚠️ Ask before doing:**

- Adding columns not in ROADMAP
- Changing FK target (organization table name from Better Auth)

**🚫 Never do:**

- Store raw API keys or webhook secrets in DB
- Use provider-specific enum
