# SENTIMAIL-047 — sent_emails Table

## Goal

Add the `sent_emails` table to the database schema for logging all email sends. Supports Phase 5.7 (gateway logging), Phase 8 (monitoring analysis), and audit/UI. Includes `is_system` and `sent_via_gateway` per ROADMAP 5.6.

## Background / Context

- ROADMAP Phase 5.6: Add sent_emails table
- Gateway tRPC context has `db`; send procedures will insert here (SENTIMAIL-048)
- `org_id` nullable for external clients; `sent_via_gateway` and `is_system` booleans

## Tech Stack & Constraints

- Drizzle ORM in `packages/db`
- PostgreSQL
- `pnpm db:generate` for migration

## Implementation Plan

### 1. Schema

1.1. Create `packages/db/src/schema/sent-emails.ts`:
   - `id` (uuid, PK)
   - `org_id` (text, nullable)
   - `provider` (text)
   - `provider_message_id` (text, nullable)
   - `from` (text)
   - `to` (text) — comma-separated or JSON string
   - `subject` (text, nullable)
   - `template_id` (text, nullable)
   - `sent_via_gateway` (boolean)
   - `is_system` (boolean)
   - `raw_provider_response` (jsonb, nullable)
   - `sent_at` (timestamp)
   - Index on `(org_id, sent_at)`, index on `provider_message_id`

1.2. Export from `packages/db/src/schema/index.ts`

1.3. Run `pnpm db:generate` in packages/db

## Files / Areas to Touch

- `packages/db/src/schema/sent-emails.ts` — new
- `packages/db/src/schema/index.ts` — export
- `packages/db/src/migrations/` — generated migration

## Acceptance Criteria

- `sent_emails` table exists with all columns
- `org_id` nullable, `sent_via_gateway` and `is_system` booleans
- Migration generated and applicable
- `pnpm build` succeeds from root

## Testing Scope

- Manual verification via db:studio

## Boundaries

**✅ Always do:** Follow existing schema patterns

**🚫 Never do:** Implement insert logic (SENTIMAIL-048)
