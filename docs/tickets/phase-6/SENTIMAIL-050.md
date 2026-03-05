# SENTIMAIL-050 — webhook_events Table

## Goal

Add the `webhook_events` table to the database schema for storing verified webhook events from providers. Supports Phase 6 (webhook listener) and Phase 8 (monitoring analysis). Single-tenant: `org_id` is required, FK to organization.

## Background / Context

- ROADMAP Phase 6.3: Add webhook_events table
- Gateway webhook route will insert verified events here (SENTIMAIL-052)
- Org resolution: query `organization` table via Drizzle, take first row (single-tenant assumption)
- Follow schema patterns from [packages/db/src/schema/sent-emails.ts](packages/db/src/schema/sent-emails.ts) and [packages/db/src/schema/provider-configs.ts](packages/db/src/schema/provider-configs.ts)

## Tech Stack & Constraints

- Drizzle ORM in `packages/db`
- PostgreSQL
- `org_id` required, FK to organization (Better Auth schema)
- `pnpm db:generate` for migration

## Implementation Plan

### 1. Schema

1.1. Create `packages/db/src/schema/webhook-events.ts`:
   - `id` (uuid, PK)
   - `org_id` (text, notNull, FK → organization.id)
   - `provider` (text, notNull)
   - `event_type` (text, notNull)
   - `provider_event_id` (text, nullable)
   - `normalized_payload` (jsonb, notNull) — NormalizedWebhookEvent.payload shape
   - `analysis_result` (jsonb, nullable) — populated by future AI analysis phase
   - `raw_payload` (jsonb, notNull)
   - `raw_headers` (jsonb, nullable)
   - `received_at` (timestamp, notNull)
   - Index on `(org_id, received_at)`, index on `provider_event_id`

1.2. Export from `packages/db/src/schema/index.ts`

1.3. Run `pnpm db:generate` in packages/db

## Files / Areas to Touch

- `packages/db/src/schema/webhook-events.ts` — new
- `packages/db/src/schema/index.ts` — export
- `packages/db/src/migrations/` — generated migration

## Acceptance Criteria

- `webhook_events` table exists with all columns
- `org_id` required, FK to organization
- `analysis_result` nullable
- Migration generated and applicable
- `pnpm build` succeeds from root

## Testing Scope

- Manual verification via db:studio

## Boundaries

**✅ Always do:** Follow existing schema patterns, org_id FK to organization

**⚠️ Ask before doing:** Changing column types or adding columns

**🚫 Never do:** Implement webhook route or insert logic (SENTIMAIL-051, SENTIMAIL-052)
