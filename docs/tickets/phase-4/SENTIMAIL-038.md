# SENTIMAIL-038 — Package scaffold (sentimail-client)

## Goal

Create `packages/sentimail-client` as a publishable npm package scaffold with TypeScript support, proper exports map, and placeholder `SentimailClient` class. This is the first package designed for external consumption; internal packages use raw TS source.

## Background / Context

- ROADMAP Phase 4.8.1: Create packages/sentimail-client with npm-ready structure
- Existing internal packages (email-core, shared-types) export raw TypeScript (`"default": "./src/index.ts"`) — fine for workspace consumers bundled by apps
- sentimail-client will be published to npm and consumed by external projects — needs proper `dist/`, dual ESM/CJS, and type exports
- Phase 7 will implement the full SentimailClient.send() logic; this ticket delivers the scaffold only

## Tech Stack & Constraints

- TypeScript, ESM (`type: "module"`)
- Extends `@sentimail/config/tsconfig.base.json`
- Depends on `@sentimail/shared-types` for `EmailPayload`, `SendResult`
- `publishConfig` for scoped npm package `@sentimail/client`

## Implementation Plan

1. Create `packages/sentimail-client/` directory

2. Add `package.json`:
   - `name: "@sentimail/client"`, `version: "0.0.1"`, `type: "module"`
   - `exports` with conditions: `types`, `import`, `require` pointing to `./dist/*`
   - `main`, `module`, `types` for compatibility
   - `files: ["dist", "README.md"]`
   - `dependencies: { "@sentimail/shared-types": "workspace:*" }`
   - `publishConfig: { access: "restricted" }` (or `public` when ready)
   - `devDependencies`: `@sentimail/config`, `typescript` (catalog)

3. Add `tsconfig.json` extending `@sentimail/config/tsconfig.base.json`

4. Create `src/index.ts`:
   - Export placeholder `SentimailClient` class with minimal constructor
   - Export `SentimailClientOptions` type (placeholder)
   - Re-export `EmailPayload` and `SendResult` from `@sentimail/shared-types`

5. Add `packages/sentimail-client` to pnpm workspace (verify `packages/*` already includes it)

## Files / Areas to Touch

- `packages/sentimail-client/package.json` — new
- `packages/sentimail-client/tsconfig.json` — new
- `packages/sentimail-client/src/index.ts` — new

## Acceptance Criteria

- `packages/sentimail-client` exists with valid package.json
- `pnpm install` from root resolves `@sentimail/client`
- `import { SentimailClient } from "@sentimail/client"` type-checks (source import; build in SENTIMAIL-039)
- No build script yet — that is SENTIMAIL-039

## Testing Scope

Manual: `pnpm install` at root, verify package resolves. Type-check: create a dummy file that imports from `@sentimail/client`.

## Boundaries

**✅ Always do without asking:**

- Stay within packages/sentimail-client
- Use workspace:* for shared-types

**⚠️ Ask before doing:**

- Adding a build script (SENTIMAIL-039)
- Changing pnpm-workspace scope

**🚫 Never do:**

- Implement SentimailClient.send() logic (Phase 7)
- Add runtime dependencies beyond shared-types
