# SENTIMAIL-055 — tRPC templates.sync Mutation

## Goal

Implement `templates.sync` tRPC mutation that looks up active provider configs, calls `listTemplates()` via `@sentimail/providers` for each provider, and upserts results into the `templates` table. Missing templates (deleted at provider) are removed from DB. Org-scoped.

## Background / Context

- Depends on SENTIMAIL-054 (templates table, db in context)
- ROADMAP Phase 7.2
- `listTemplates()` exists in [packages/providers/src/dispatch.ts](packages/providers/src/dispatch.ts)
- Provider configs: [packages/db/src/schema/provider-configs.ts](packages/db/src/schema/provider-configs.ts)
- API key source: provider_configs.api_key_ref (Vault path, Phase 11) or env fallback for dev

## Tech Stack & Constraints

- tRPC mutation, protected procedure
- Drizzle for upsert and delete
- `listTemplates` from `@sentimail/providers`
- Single-tenant: org from `ctx.session.activeOrganizationId` or first org in DB
- For resend, env fallback: `RESEND_API_KEY` or `SYSTEM_EMAIL_API_KEY` when api_key_ref not set

## Implementation Plan

### 1. API key resolution

1.1. Create helper (or inline) to resolve API key for a provider:
   - Query `provider_configs` WHERE org_id = :orgId AND provider = :provider AND is_active = true LIMIT 1
   - If row has `api_key_ref`: read from Vault (Phase 11) — for now, skip (api_key_ref typically null)
   - Fallback: for provider "resend", use `env.RESEND_API_KEY ?? env.SYSTEM_EMAIL_API_KEY`
   - If no key → throw TRPCError BAD_REQUEST "No API key configured for provider"

1.2. Add `RESEND_API_KEY` to `packages/env/src/server.ts` (optional string) — used when provider_configs has no api_key_ref. Document in .env.example.

### 2. templates.sync mutation

2.1. Create `packages/api/src/routers/templates.ts`:
   - Import `db`, `templates`, `providerConfig`, `listTemplates` from providers, `eq`, `and`, `inArray` from drizzle-orm
   - Input schema: `z.object({ provider: z.string().optional() })` — if provided, sync only that provider; else sync all active
   - Get orgId: `ctx.session.activeOrganizationId` or fallback: `db.select({ id: organization.id }).from(organization).limit(1)` → first row
   - If no orgId → throw UNAUTHORIZED

2.2. Sync logic:
   - Query active provider_configs for orgId (filter by provider if input.provider set)
   - For each config: resolve api_key, call `listTemplates({ provider, apiKey })`
   - Collect all NormalizedTemplate[] from provider
   - Upsert: for each template, `db.insert(templates).values({...}).onConflictDoUpdate(...)` on (org_id, provider, provider_template_id)
   - Delete stale: templates in DB for this org+provider whose provider_template_id not in fetched list → delete

2.3. Return: `{ synced: number, deleted: number }` (counts)

### 3. Wire router

3.1. Add `templatesRouter` to [packages/api/src/routers/index.ts](packages/api/src/routers/index.ts): `templates: templatesRouter`

### 4. Error handling

4.1. Catch `CapabilityNotSupported` → TRPCError BAD_REQUEST "Provider does not support listing templates"
4.2. Catch `ProviderAuthError` → TRPCError BAD_REQUEST "Invalid API key for provider"
4.3. Catch provider rate limit / server errors → TRPCError INTERNAL_SERVER_ERROR with generic message

## Files / Areas to Touch

- `packages/api/src/routers/templates.ts` — new
- `packages/api/src/routers/index.ts` — add templates router
- `packages/env/src/server.ts` — optional RESEND_API_KEY
- `.env.example` — document RESEND_API_KEY for server (optional)

## Acceptance Criteria

- `templates.sync` mutation exists and is protected
- Syncs templates from provider(s) into templates table
- Upserts by (org_id, provider, provider_template_id)
- Deletes templates no longer returned by provider
- Optional provider filter works
- Returns { synced, deleted } counts
- All tests pass (if any)
- `pnpm build` succeeds from root

## Testing Scope

- Unit tests with mocked listTemplates and db
- Or manual validation via dashboard

## Boundaries

**✅ Always do:**
- Use listTemplates from @sentimail/providers
- Org-scoped, use activeOrganizationId or first org
- Upsert + delete stale logic

**⚠️ Ask before doing:**
- Adding providers beyond resend for api key fallback

**🚫 Never do:**
- Import adapter sub-packages directly
- Store raw API keys in DB
