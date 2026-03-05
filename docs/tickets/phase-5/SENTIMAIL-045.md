# SENTIMAIL-045 — Gateway tRPC: Send-Mail Procedures

## Goal

Set up tRPC in the gateway (similar to the dashboard server). Implement per-provider send procedures (e.g. `sendMail.resend`) behind a Bearer-protected router. The gateway will eventually share API logic with the dashboard via a `shared-api` package (ROADMAP refactoring); for now, tRPC is initialised directly in the gateway app.

## Background / Context

- Depends on SENTIMAIL-044 (Bearer auth)
- ROADMAP Phase 5.4: gateway send endpoint
- Gateway tRPC setup mirrors `@sentimail/api` package structure (context.ts, index.ts with initTRPC, router, procedures)
- Future refactor will consolidate into `shared-api` package
- Per-provider routes: `sendMail.resend`, `sendMail.sendgrid` (when added) — no dynamic `:provider` param
- `@sentimail/client` will call the tRPC endpoint (procedure path encodes provider)

## Tech Stack & Constraints

- tRPC with Hono via `@hono/trpc-server`
- Structure mirrors [packages/api](packages/api): `context.ts`, `index.ts` (initTRPC, router, procedures)
- tRPC context only: `{ db, headers }` — no Hono context exposed; headers extracted in createContext for bearerProcedure
- Bearer validation in `bearerProcedure` — same pattern as `protectedProcedure` in `@sentimail/api`
- DB from `@sentimail/db` (exported singleton)
- Provider API key from env: `RESEND_API_KEY` for resend
- `sendEmail(provider, payload, { apiKey })` from `@sentimail/providers`

## Implementation Plan

### 1. Gateway env

1.1. Update `packages/env/src/gateway.ts`: add `RESEND_API_KEY`
1.2. Gateway uses shared `db` from `@sentimail/db`; `db` requires `DATABASE_URL` (from server env). In deployment, gateway and server typically share the same env file.

### 2. Gateway tRPC setup (mirror packages/api)

2.1. Create `apps/gateway/src/trpc/context.ts`:
   - `createContext({ context })` — receives Hono context from tRPC adapter (same signature as [packages/api/src/context.ts](packages/api/src/context.ts))
   - Extract `headers` from `context.req.raw.headers` for use in procedures
   - Import `db` from `@sentimail/db` directly
   - Return `{ db, headers }` — plain tRPC context, no Bearer validation, no Hono type exposed

2.2. Create `apps/gateway/src/trpc/index.ts` (mirror [packages/api/src/index.ts](packages/api/src/index.ts)):
   - `initTRPC.context<GatewayContext>()`
   - `router`, `bearerProcedure`
   - `bearerProcedure = t.procedure.use()` — reads `ctx.headers.get("Authorization")`, checks `Bearer ` prefix, timing-safe compare token to `GATEWAY_SECRET`, throws `TRPCError` UNAUTHORIZED on failure (same pattern as `protectedProcedure` checking `ctx.session`)

### 3. Send-mail router

3.1. Create `apps/gateway/src/trpc/routers/send-mail.ts`:
   - `sendMail` sub-router with procedure `resend`
   - `sendMail.resend`: input = `EmailPayload` (zod schema), calls `sendEmail("resend", payload, { apiKey: env.RESEND_API_KEY })`, returns `SendResult`
   - Reuse `ctx.db` from context (for future logging; not used in this ticket)

3.2. Create `apps/gateway/src/trpc/routers/index.ts`: merge sendMail into app router

### 4. Mount tRPC in gateway

4.1. Update `apps/gateway/src/index.ts`:
   - Add `@hono/trpc-server`, `@trpc/server` dependencies
   - Mount `trpcServer({ router: appRouter, createContext })` at `/trpc/*`
   - Remove or repurpose existing auth middleware (Bearer check moves to tRPC context)
   - Keep `/health` public (no tRPC)

### 5. Tests

5.1. Create `apps/gateway/src/__tests__/send-mail.test.ts`: mock `sendEmail`, call tRPC via `app.request()` or tRPC caller, assert Bearer required, valid payload returns `SendResult`

### 6. Documentation

6.1. Add `RESEND_API_KEY` to `.env.example` for gateway (DATABASE_URL shared with server)

## Files / Areas to Touch

- `packages/env/src/gateway.ts` — RESEND_API_KEY
- `apps/gateway/package.json` — @trpc/server, @hono/trpc-server, @sentimail/db
- `apps/gateway/src/trpc/context.ts` — new (mirror packages/api/context.ts shape)
- `apps/gateway/src/trpc/index.ts` — new (mirror packages/api/index.ts: initTRPC, router, bearerProcedure)
- `apps/gateway/src/trpc/routers/send-mail.ts` — new
- `apps/gateway/src/trpc/routers/index.ts` — new
- `apps/gateway/src/index.ts` — mount tRPC, remove auth middleware from route level
- `apps/gateway/src/__tests__/send-mail.test.ts` — new
- `.env.example` — RESEND_API_KEY

## Acceptance Criteria

- tRPC mounted at `/trpc/*`
- `sendMail.resend` procedure requires valid Bearer token, accepts `EmailPayload`, returns `SendResult`
- DB available in tRPC context for routes that need it
- Invalid/missing Bearer returns tRPC UNAUTHORIZED
- All tests pass
- `pnpm build` succeeds from root

## Testing Scope

- Unit tests with mocked `sendEmail`; use tRPC caller or Hono `app.request()` to hit procedure

## Boundaries

**✅ Always do without asking:**

- Use `EmailPayload`, `SendResult` from shared-types
- Bearer auth in bearerProcedure middleware (not context)
- Per-provider procedures (sendMail.resend), not dynamic path

**⚠️ Ask before doing:**

- Adding providers beyond resend
- Sharing router with @sentimail/api (future shared-api)

**🚫 Never do:**

- Error mapping middleware (SENTIMAIL-046)
- Logging to sent_emails (SENTIMAIL-048)
- Vault or key lookup
