# SENTIMAIL-008 — Create packages/email-core scaffold

## Goal

Create the `packages/email-core` package as the provider-agnostic dispatch layer. This package will hold the adapter registry and email core service that all apps (gateway, worker, api) call—never importing providers directly.

## Background / Context

- ROADMAP.md Phase 1.1 specifies: init package, depends on shared-types only, no provider SDKs
- Core architectural invariant: apps/gateway and apps/worker never import from packages/providers/* — only email-core
- Follow the package structure from [packages/db/package.json](packages/db/package.json) for naming (`@sentimail/{name}`), `type: "module"`, and exports pattern
- The shared tsconfig base lives in [packages/config/tsconfig.base.json](packages/config/tsconfig.base.json); packages extend it via `"extends": "@sentimail/config"`
- pnpm-workspace.yaml already includes `packages/*` — no workspace changes needed
- See [packages/shared-types/package.json](packages/shared-types/package.json) for a minimal package pattern

## Tech Stack & Constraints

- TypeScript (from catalog)
- pnpm workspaces
- Single runtime dependency: `@sentimail/shared-types` only — no Resend SDK, no other provider SDKs
- Extend `@sentimail/config` for tsconfig

## Research Step

Before planning or implementing, use Context7 to fetch current docs for:

- TypeScript — package.json `exports` field for library packages
- pnpm — workspace package structure and internal package references

Summarize relevant findings in 3–5 bullet points before proceeding.

## Implementation Plan

1. Create `packages/email-core/package.json` with:
   - `name: "@sentimail/email-core"`
   - `type: "module"`
   - `exports` pointing to `./src/index.ts` (no `./*` subpath exports required for this ticket)
   - `dependencies`: `@sentimail/shared-types: workspace:*` only
   - `devDependencies`: `@sentimail/config: workspace:*`, `typescript: catalog:`

2. Create `packages/email-core/tsconfig.json`:
   - `"extends": "@sentimail/config/tsconfig.base.json"`
   - `"include": ["src/**/*"]`

3. Create `packages/email-core/src/index.ts`:
   - Empty file or single comment: `// Public export surface for @sentimail/email-core`
   - No exports yet — this ticket only creates the scaffold

4. Run `pnpm install` from workspace root to link the new package

5. Run `pnpm build` from workspace root (or `pnpm turbo build`) — must pass with no TypeScript errors

## Files / Areas to Touch

- `packages/email-core/package.json` — new file
- `packages/email-core/tsconfig.json` — new file
- `packages/email-core/src/index.ts` — new file

## Acceptance Criteria

- `packages/email-core/package.json` exists with `"name": "@sentimail/email-core"`, `"type": "module"`, and only `@sentimail/shared-types` as a runtime dependency
- No provider SDKs (resend, etc.) in dependencies
- `packages/email-core/tsconfig.json` extends `@sentimail/config`
- `packages/email-core/src/index.ts` exists and is valid TypeScript (empty or comment-only)
- `import {} from "@sentimail/email-core"` resolves without error when used from another workspace package
- `pnpm build` (or `pnpm turbo build`) passes from workspace root with no TypeScript errors
- No existing tests are broken (if any tests exist, they must pass)

## Testing Scope

No unit tests required for this ticket. Package scaffolding is verified by build success.

## Boundaries

**✅ Always do without asking:**

- Follow naming conventions from [packages/db/package.json](packages/db/package.json)
- Stay within the files listed above

**⚠️ Ask before doing:**

- Adding any dependency other than `@sentimail/shared-types`
- Creating files not listed above
- Modifying `pnpm-workspace.yaml` or `turbo.json`

**🚫 Never do:**

- Add Resend or any provider SDK as a dependency
- Commit secrets or credentials
- Modify CI/CD configuration
- Touch authentication logic
- Delete files not explicitly listed
