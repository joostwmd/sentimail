# SENTIMAIL-039 — Build tooling + barrel export (sentimail-client)

## Goal

Add build tooling to `packages/sentimail-client` producing `dist/` with ESM, CJS, and type declarations. Wire the package into the monorepo build pipeline. Ensure the barrel export includes `SentimailClient`, options type, and re-exported shared types.

## Background / Context

- Depends on SENTIMAIL-038 (package scaffold must exist)
- ROADMAP Phase 4.8.2: tsdown or tsc, build script, dist output
- Apps (gateway, server) use tsdown; packages typically use raw TS — sentimail-client is the first package requiring a publishable build
- Turbo `build` task has `dependsOn: ["^build"]` — adding a build script to sentimail-client will include it automatically

## Tech Stack & Constraints

- tsdown (already used by gateway, server) — or tsc + tsup if preferred
- Output: `dist/*.mjs`, `dist/*.cjs`, `dist/*.d.ts`
- `files` in package.json: `["dist", "README.md"]` — only ship built artifacts
- Exports must reference `./dist/` after build

## Implementation Plan

1. Add devDependencies to `packages/sentimail-client/package.json`:
   - `tsdown` (or match catalog version from apps)
   - `@sentimail/config`, `typescript`

2. Create `packages/sentimail-client/tsdown.config.ts`:
   - Entry: `./src/index.ts`
   - Format: `esm` and optionally `cjs`
   - OutDir: `./dist`
   - Generate `.d.ts` (tsdown supports this; check tsdown docs)
   - `noExternal: [/@sentimail\/.*/]` if bundling deps, or external for shared-types (consumers install it)

3. Add `build` script to package.json: `"build": "tsdown"`

4. Update `package.json` exports to point to `./dist/index.mjs`, `./dist/index.cjs`, `./dist/index.d.ts` (or equivalent)
   - Condition order: `types` first, then `import`, then `require`

5. Ensure barrel `src/index.ts` exports:
   - `SentimailClient` class
   - `SentimailClientOptions` type
   - Re-export `EmailPayload`, `SendResult` from `@sentimail/shared-types`

6. Add `files: ["dist", "README.md"]` to package.json

7. Verify `pnpm build` from root runs sentimail-client build (turbo will pick it up via workspace)

## Files / Areas to Touch

- `packages/sentimail-client/package.json` — build script, files, exports, devDeps
- `packages/sentimail-client/tsdown.config.ts` — new
- `packages/sentimail-client/src/index.ts` — ensure barrel exports (may already exist from 038)

## Acceptance Criteria

- `pnpm build` from root succeeds
- `packages/sentimail-client/dist/` contains built output (mjs, d.ts at minimum)
- `import { SentimailClient, EmailPayload } from "@sentimail/client"` works from a consumer
- Package can be consumed via `workspace:*` from apps

## Testing Scope

Manual: `pnpm build --filter @sentimail/client`, inspect dist/. Add a smoke test in apps/gateway or a test file that imports from `@sentimail/client` and verifies types.

## Boundaries

**✅ Always do without asking:**

- Use tsdown (consistent with apps)
- Stay within packages/sentimail-client

**⚠️ Ask before doing:**

- Adding CJS build if tsdown ESM-only (many tools support ESM now)
- Changing turbo build pipeline

**🚫 Never do:**

- Implement SentimailClient.send() logic (Phase 7)
- Bundle @sentimail/shared-types into the client (re-export types; let consumers resolve)
