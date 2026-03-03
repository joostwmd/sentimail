# SENTIMAIL-026 — apps/gateway scaffold

## Goal

Create a minimal Hono standalone app at `apps/gateway`. This is a scaffold only — actual email ingestion logic lands in Phase 7. The package must never import from `packages/providers/resend`; the boundary is enforced by depending only on `@sentimail/email-core`.

## Background / Context

- ROADMAP.md Phase 3.4 specifies: `apps/gateway` — Hono standalone, depends on email-core only, never imports providers/resend
- The gateway is kept separate from `apps/server` (admin API) to enforce the core architectural invariant at the package boundary
- `apps/server` runs on port 3000, `apps/web` on 3001; gateway needs a distinct port (e.g. 3002)
- See [apps/server/package.json](apps/server/package.json) and [apps/server/src/index.ts](apps/server/src/index.ts) for structure to mirror

## Tech Stack & Constraints

- Hono for HTTP
- `@hono/node-server` for serving
- TypeScript, extends `@sentimail/config/tsconfig.base.json`
- tsdown for build, tsx for dev
- Dependencies: `hono`, `@hono/node-server`, `@sentimail/email-core` only — no `@sentimail/auth`, `@sentimail/db`, `@sentimail/api`, or any provider package

## Implementation Plan

1. Create `apps/gateway/package.json`:
   - `name: "gateway"`
   - `type: "module"`
   - `main: "src/index.ts"`
   - Scripts: `build` (tsdown), `check-types` (tsc -b), `dev` (tsx watch src/index.ts), `start` (node dist/index.mjs)
   - Dependencies: `hono`, `@hono/node-server`, `@sentimail/email-core` (workspace:*)
   - DevDependencies: `@sentimail/config`, `tsdown`, `tsx`, `typescript`, `@types/node` (catalog where applicable)

2. Create `apps/gateway/tsconfig.json`:
   - Extend `@sentimail/config/tsconfig.base.json`
   - `composite: true`, `outDir: "dist"`, `baseUrl: "."`
   - Simpler than server — no jsx/paths needed for now

3. Create `apps/gateway/src/index.ts`:
   - Import Hono and `@hono/node-server`
   - Add `GET /health` route returning `{ status: "ok" }`
   - Serve on port 3002 (or via env `GATEWAY_PORT` if you add env package; keep it simple — hardcoded 3002 for scaffold is fine)
   - Log startup message

4. Ensure `turbo.json` already has `dev` and `build` pipelines that will pick up the new app (workspace `apps/*` is included)

5. Add `dev:gateway` to root `package.json`: `turbo -F gateway dev`

6. Run `pnpm install` and `pnpm build` — must pass

## Files / Areas to Touch

- `apps/gateway/package.json` — new file
- `apps/gateway/tsconfig.json` — new file
- `apps/gateway/src/index.ts` — new file
- `package.json` — add `dev:gateway` script (optional convenience; turbo dev will run it if filtered)

## Acceptance Criteria

- `apps/gateway` exists with package.json, tsconfig.json, src/index.ts
- `GET /health` returns `{ status: "ok" }` when gateway is running
- Gateway runs on port 3002
- `package.json` dependencies include only `hono`, `@hono/node-server`, `@sentimail/email-core` — no provider packages
- `pnpm build` passes from root
- `pnpm dev:gateway` (or `turbo -F gateway dev`) starts the gateway
- No TypeScript errors

## Testing Scope

Manual: start gateway, curl localhost:3002/health. No unit tests required for scaffold.

## Boundaries

**✅ Always do without asking:**

- Mirror package structure from apps/server (scripts, tsconfig pattern)
- Stay within the files listed above
- Never add `@sentimail/providers-resend` or any provider package as a dependency

**⚠️ Ask before doing:**

- Adding tRPC, auth, or db dependencies
- Implementing actual email ingestion (Phase 7)

**🚫 Never do:**

- Import from `packages/providers/resend` or any provider package
- Add provider-specific logic
