# SENTIMAIL-044 — Gateway Auth Middleware

## Goal

Add an auth middleware to the gateway that validates the `Authorization: Bearer <secret>` header against the `GATEWAY_SECRET` environment variable. Only legitimate requests (those with a matching secret) are routed through to protected endpoints; mismatches or missing headers receive 401. Public routes such as `/health` remain unauthenticated.

## Background / Context

- Depends on SENTIMAIL-043 (client sends Bearer token)
- ROADMAP Phase 5.3: Gateway auth middleware
- The `@sentimail/client` sends `Authorization: Bearer {secret}` on every request to `/send-mail/:provider`
- The gateway must assert the secret before processing email send requests
- SENTIMAIL-042 (ADR) specifies "auth via shared secret"

## Tech Stack & Constraints

- Hono middleware: validate Bearer token, return 401 JSON on failure
- Environment: `GATEWAY_SECRET` validated via `@sentimail/env` gateway schema
- Timing-safe comparison: `crypto.timingSafeEqual` to prevent timing attacks
- No new runtime dependencies beyond `@sentimail/env`

## Implementation Plan

### 1. Gateway env schema in @sentimail/env

1.1. Create `packages/env/src/gateway.ts`:
   - `GATEWAY_SECRET`: z.string().min(16) — shared secret for Bearer auth (generate via `openssl rand -base64 32`)
   - `NODE_ENV`: z.enum(["development", "production", "test"]).default("development")
   - Use `createEnv` from `@t3-oss/env-core`, `dotenv/config`

1.2. Add `"./gateway"` export to `packages/env/package.json`

### 2. Auth middleware

2.1. Create `apps/gateway/src/middleware/auth.ts`:
   - Import `env` from `@sentimail/env/gateway`
   - Extract `Authorization` header, check `Bearer ` prefix
   - Use `crypto.timingSafeEqual` with Buffer comparison (encode secret and token as UTF-8, pad to same length for timing safety if lengths differ)
   - On valid match: call `next()`
   - On failure (missing header, malformed, wrong token): return `c.json({ ok: false, error: "Unauthorized" }, 401)`

2.2. Timing-safe handling: if token and secret lengths differ, compare against a padded/dummy buffer of the expected length to avoid short-circuit leaks

### 3. Wire middleware and env in gateway

3.1. Add `@sentimail/env` dependency to `apps/gateway/package.json`

3.2. Update `apps/gateway/src/index.ts`:
   - Import `env` from `@sentimail/env/gateway`
   - Import auth middleware
   - `app.use("/send-mail/*", authMiddleware)` — protects only send-mail routes
   - `/health` stays public (no middleware)
   - Port from `env.PORT` or `process.env.PORT` with fallback to 3002 (gateway env can add PORT schema if desired; ticket keeps port simple)

### 4. Tests

4.1. Create `apps/gateway/src/__tests__/auth.test.ts`:
   - Mock or set `GATEWAY_SECRET` in test env
   - Use Hono `app.request()` to hit protected route
   - Valid Bearer token → 200 (or passes through to next handler)
   - Missing Authorization → 401
   - Wrong token → 401
   - Malformed header (e.g. `Basic xyz`) → 401
   - `/health` without auth → 200 (public)

### 5. Documentation

5.1. Add `GATEWAY_SECRET=` to `.env.example` with comment: generate via `openssl rand -base64 32`

## Files / Areas to Touch

- `packages/env/src/gateway.ts` — new
- `packages/env/package.json` — add ./gateway export
- `apps/gateway/src/middleware/auth.ts` — new
- `apps/gateway/src/index.ts` — import env, mount auth middleware
- `apps/gateway/package.json` — add @sentimail/env
- `apps/gateway/src/__tests__/auth.test.ts` — new
- `.env.example` — add GATEWAY_SECRET

## Acceptance Criteria

- `GATEWAY_SECRET` validated at gateway startup via @sentimail/env
- Auth middleware validates Bearer token against GATEWAY_SECRET with timing-safe comparison
- Requests to `/send-mail/*` without valid token receive 401
- `/health` remains public (no auth required)
- All tests pass (`pnpm test`)
- `pnpm build` succeeds from root

## Testing Scope

- Unit tests with Hono `app.request()` — no real HTTP server
- Test valid token, missing header, wrong token, malformed header, public route

## Boundaries

**✅ Always do without asking:**

- Use timing-safe comparison for secret validation
- Bearer token auth only
- Follow existing @sentimail/env patterns (server.ts, web.ts)

**⚠️ Ask before doing:**

- Adding new dependencies
- Changing the auth mechanism

**🚫 Never do:**

- Implement `POST /send-mail/:provider` handler (separate ticket)
- Add per-org API keys or Vault lookup
