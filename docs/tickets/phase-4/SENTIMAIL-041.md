# SENTIMAIL-041 — Verification (build + consumption)

## Goal

Verify that `@sentimail/client` builds correctly and can be consumed. Add a minimal smoke test. Demonstrate consumption from `apps/gateway` via `workspace:*`.

## Background / Context

- Depends on SENTIMAIL-038, SENTIMAIL-039, SENTIMAIL-040
- ROADMAP Phase 4.8.4: Verification
- Ensures the package is usable before Phase 7 implements full send logic
- Gateway will eventually use SentimailClient to forward sends — early integration validates the contract

## Tech Stack & Constraints

- Vitest (or existing test runner) for smoke test
- Gateway app as consumer — add workspace dependency and a minimal import
- No runtime behavior beyond import/type-check — SentimailClient is a stub

## Implementation Plan

1. Verify `pnpm build` from root succeeds:
   - All packages build, including `@sentimail/client`
   - No TypeScript or build errors

2. Add smoke test in `packages/sentimail-client/src/__tests__/` (or `__tests__/` at package root):
   - Test file: `smoke.test.ts` (or similar)
   - Import `{ SentimailClient, EmailPayload, SendResult }` from `../index` (or `@sentimail/client`)
   - Assert: `new SentimailClient({})` does not throw (or returns instance)
   - Assert: types are defined (compile-time; no runtime check needed for types)
   - Run with `pnpm test` from package or root

3. Add `@sentimail/client` to `apps/gateway`:
   - In `apps/gateway/package.json`: `"@sentimail/client": "workspace:*"`
   - Add a minimal import in gateway code (e.g. in a route or startup file):
     - `import { SentimailClient } from "@sentimail/client"`
     - Optionally instantiate or just ensure the import type-checks
   - Run `pnpm build` for gateway — must succeed

4. Document in ticket or README that gateway now consumes the client (for Phase 7 integration)

## Files / Areas to Touch

- `packages/sentimail-client/src/__tests__/smoke.test.ts` — new (or equivalent)
- `apps/gateway/package.json` — add @sentimail/client dependency
- `apps/gateway/src/**` — add minimal import (one file, e.g. index or a route)

## Acceptance Criteria

- `pnpm build` from root succeeds
- Smoke test in sentimail-client passes
- Gateway builds with `@sentimail/client` as dependency
- Gateway imports SentimailClient (or types) without error

## Testing Scope

- Automated: smoke test runs in CI (if configured) or via `pnpm test`
- Manual: `pnpm build`, `pnpm test` from root

## Boundaries

**✅ Always do without asking:**

- Minimal changes to gateway — import only, no logic
- Smoke test should be fast and trivial

**⚠️ Ask before doing:**

- Adding Vitest to sentimail-client if not already in workspace
- Wiring gateway to actually call SentimailClient.send() (Phase 7)

**🚫 Never do:**

- Implement SentimailClient.send() (Phase 7)
- Add heavy integration tests or mocks
