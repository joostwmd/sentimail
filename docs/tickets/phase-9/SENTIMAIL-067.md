# SENTIMAIL-067 — Email Analysis Database Schema

## Goal

Add the `email_analysis` table and update `sent_emails` table to support email analysis tracking and webhook correlation.

## Background / Context

- Follows design in `docs/EMAIL_MONITORING_SYSTEM_DESIGN.md`
- Separate analysis results from webhook storage for cleaner data model
- Follow existing schema patterns in `packages/db/src/schema/sent-emails.ts` and `packages/db/src/schema/webhook-events.ts`
- Analysis table links to both sent emails and webhook events

## Tech Stack & Constraints

- Drizzle ORM in `packages/db`
- PostgreSQL with proper indexing
- Foreign key relationships to organization table
- Follow existing schema naming conventions

## Research Step

Before planning or implementing, use Context7 to fetch current docs for:
- Drizzle ORM — table relationships and foreign keys
- PostgreSQL — JSONB column types and indexing

Summarize relevant findings in 3–5 bullet points before proceeding.

## Implementation Plan

Produce detailed step-by-step implementation plan before coding.

## Files / Areas to Touch

- `packages/db/src/schema/email-analysis.ts` — new analysis table schema
- `packages/db/src/schema/sent-emails.ts` — add new columns for correlation and priority
- `packages/db/src/schema/index.ts` — export new schema
- `packages/db/src/migrations/` — generated migration files

## Acceptance Criteria

- `email_analysis` table has `id` (uuid PK), `org_id` (FK to organization), `sent_email_id` (FK to sent_emails), `result` (enum: legit/fraud/suspicious), `sent_by` (enum: app/system/external), `analysis_details` (jsonb), `webhook_events_analyzed` (uuid array), `analyzed_at` (timestamp)
- `email_analysis` has unique constraint on `sent_email_id` (one analysis per email)
- `sent_emails` table adds `internal_flag` (boolean default false), `gateway_request_id` (text nullable), `correlation_hash` (text nullable), `priority` (integer default 2)
- Proper indexes on `(org_id, analyzed_at)` for email_analysis and `correlation_hash` for sent_emails
- Relations defined between email_analysis and organization, sent_emails, webhook_events
- `pnpm db:generate` in packages/db succeeds
- Migration applies successfully to test database
- No TypeScript errors in schema files

## Testing Scope

Manual verification via db:studio and migration testing.

## Boundaries

**✅ Always do:**
- Follow existing schema patterns and naming conventions
- Add proper foreign key constraints and indexes
- Use consistent column types with existing tables

**⚠️ Ask before doing:**
- Adding additional columns not specified in acceptance criteria
- Changing existing table structures beyond specified updates

**🚫 Never do:**
- Modify existing foreign key relationships
- Change column types in existing tables without migration strategy