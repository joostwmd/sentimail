# SENTIMAIL-056 — tRPC templates.list & templates.setActive

## Goal

Implement `templates.list` (query, filterable by provider) and `templates.setActive` (mutation) tRPC procedures. Both org-scoped, protected procedures.

## Background / Context

- Depends on SENTIMAIL-054 (templates table, db in context), SENTIMAIL-055 (templates.sync)
- ROADMAP Phase 7.3
- templates.list: read-only, used by dashboard UI
- templates.setActive: toggles is_active for a template (used when sending via template)

## Tech Stack & Constraints

- tRPC query and mutation, protected procedures
- Drizzle for select and update
- Single-tenant: org from `ctx.session.activeOrganizationId` or first org

## Implementation Plan

### 1. templates.list

1.1. In `packages/api/src/routers/templates.ts`:
   - Input: `z.object({ provider: z.string().optional() })`
   - Get orgId (same pattern as SENTIMAIL-055)
   - Query: `db.select().from(templates).where(and(eq(templates.orgId, orgId), ...))`
   - If input.provider provided, add `eq(templates.provider, input.provider)`
   - Order by: `name` asc (or syncedAt desc)
   - Return array of template rows

1.2. Output shape: `{ id, orgId, provider, providerTemplateId, name, alias, isActive, createdAt, updatedAt, syncedAt }`

### 2. templates.setActive

2.1. Input: `z.object({ templateId: z.string().uuid(), isActive: z.boolean() })`
2.2. Verify template belongs to org: select template by id, check orgId matches ctx org
2.3. If not found or org mismatch → throw TRPCError NOT_FOUND
2.4. Update: `db.update(templates).set({ isActive: input.isActive, updatedAt: new Date() }).where(eq(templates.id, input.templateId))`
2.5. Return `{ ok: true }` or the updated template

### 3. Org resolution helper

3.1. Extract org resolution (activeOrganizationId or first org) into a shared helper used by list, setActive, and sync — or keep inline for clarity per procedure

## Files / Areas to Touch

- `packages/api/src/routers/templates.ts` — add list and setActive to existing router (created in SENTIMAIL-055)

## Acceptance Criteria

- `templates.list` returns templates for org, optionally filtered by provider
- `templates.setActive` updates is_active for a template, org-scoped
- Unauthorized access (wrong org) returns NOT_FOUND
- `pnpm build` succeeds from root

## Testing Scope

- Unit tests with mocked db
- Or manual validation

## Boundaries

**✅ Always do:**
- Org-scope all queries
- Validate template ownership before setActive

**🚫 Never do:**
- Allow setActive on template from another org
