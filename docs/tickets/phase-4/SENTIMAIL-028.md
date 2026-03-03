# SENTIMAIL-028 — Install Better Auth in apps/server + Hono mount

## Goal

Install `better-auth` in `apps/server`, configure email+password provider, and mount the auth handler on Hono at `/api/auth/**`. Establishes the foundation for Phase 4 auth and organisations.

## Background / Context

- ROADMAP.md Phase 4.1 specifies: Install better-auth in apps/api; Email + password provider; Mount on Hono: `app.on(['GET','POST'], '/api/auth/**', ...)`
- The codebase uses `apps/server` (not apps/api) — auth is mounted there
- Better Auth handler must be mounted before other routes; CORS must allow credentials for auth cookies
- See [apps/server/src/index.ts](apps/server/src/index.ts) — auth handler is already mounted; this ticket ensures full Better Auth config exists

## Tech Stack & Constraints

- `better-auth` package
- Hono `app.on(['GET','POST'], '/api/auth/*', (c) => auth.handler(c.req.raw))` pattern
- Email+password enabled via `emailAndPassword: { enabled: true }`
- Env vars: `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`

## Research Step

Before implementing, use Context7 or Better Auth docs to verify:

- Correct `betterAuth()` config for Drizzle adapter (database connection)
- Hono integration: passing `c.req.raw` to `auth.handler()`
- `basePath` default `/api/auth` — ensure mount path matches

Summarize findings in 3–5 bullet points before proceeding.

## Implementation Plan

1. Add `better-auth` to `apps/server` dependencies (pnpm workspace or catalog)

2. Create or update `apps/server/src/auth.ts` (or equivalent auth module):
   - Import `betterAuth` from `better-auth`
   - Configure: `database` (Drizzle adapter with `packages/db` connection), `emailAndPassword: { enabled: true }`, `secret` from env, `baseURL` from env
   - Export `auth` instance

3. Ensure `apps/server/src/index.ts` mounts auth: `app.on(["POST", "GET"], "/api/auth/*", (c) => auth.handler(c.req.raw))` — verify existing mount or add

4. Add to `.env.example`:
   - `BETTER_AUTH_SECRET=` — min 32 chars; generate via `openssl rand -base64 32`
   - `BETTER_AUTH_URL=` — base URL e.g. `http://localhost:3000`

5. Run `pnpm install` and `pnpm build` — must pass

## Files / Areas to Touch

- `apps/server/package.json` — add better-auth dependency
- `apps/server/src/auth.ts` or `packages/auth/src/index.ts` — auth config (follow existing project structure)
- `apps/server/src/index.ts` — ensure auth mount (may already exist)
- `.env.example` — BETTER_AUTH_SECRET, BETTER_AUTH_URL

## Acceptance Criteria

- `better-auth` installed in apps/server
- Auth handler mounts at `/api/auth/**` and responds to GET/POST
- `emailAndPassword: { enabled: true }` configured
- `BETTER_AUTH_SECRET` and `BETTER_AUTH_URL` documented in `.env.example`
- `pnpm build` passes
- No TypeScript errors
- `GET /api/auth/ok` returns `{ status: "ok" }` when auth is configured (Better Auth health check)

## Testing Scope

Manual: start server, call `GET /api/auth/ok`. No unit tests required for this ticket.

## Boundaries

**✅ Always do without asking:**

- Use existing project structure for auth module location
- Stay within the files listed above
- Mount on `/api/auth/*` to match Better Auth default basePath

**⚠️ Ask before doing:**

- Changing database adapter or connection pattern
- Adding plugins beyond email+password (organization plugin is SENTIMAIL-030)

**🚫 Never do:**

- Commit BETTER_AUTH_SECRET or real credentials
- Import provider packages directly in server (auth is separate from email-core)
