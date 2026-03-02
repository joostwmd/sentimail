# SENTIMAIL-001 — Create packages/shared-types scaffold

## Goal

Create the `packages/shared-types` package as a pure TypeScript package with no runtime dependencies. This package will hold all shared interfaces and types that every other package in Sentimail depends on (Phase 0 foundation).

## Background / Context

- ROADMAP.md Phase 0.1 specifies: init package, tsconfig.json, no runtime deps, export barrel from index.ts
- Follow the package structure from [packages/db/package.json](packages/db/package.json) for naming (`@sentimail/{name}`), `type: "module"`, and exports pattern
- The shared tsconfig base lives in [packages/config/tsconfig.base.json](packages/config/tsconfig.base.json); packages extend it via `"extends": "@sentimail/config"`
- pnpm-workspace.yaml already includes `packages/*` — no workspace changes needed
- See [packages/env/package.json](packages/env/package.json) for a minimal package with few dependencies

## Tech Stack & Constraints

- TypeScript (from catalog)
- pnpm workspaces
- No runtime dependencies — shared-types is types-only
- Extend `@sentimail/config` for tsconfig

## Research Step

Before planning or implementing, use Context7 to fetch current docs for:

- TypeScript — package.json `exports` field and `types` for type-only packages
- pnpm — workspace package structure and internal package references

Summarize relevant findings in 3–5 bullet points before proceeding.

## Implementation Plan

1. Create `packages/shared-types/package.json` with:
   - `name: "@sentimail/shared-types"`
   - `type: "module"`
   - `exports` pointing to `./src/index.ts` (no `./*` subpath exports required for this ticket)
   - No `dependencies` (empty object or omit)
   - `devDependencies`: `@sentimail/config: workspace:*`, `typescript: catalog:`

2. Create `packages/shared-types/tsconfig.json`:
   - `"extends": "@sentimail/config"`
   - `"include": ["src/**/*"]`
   - `"compilerOptions": { "outDir": "dist" }` if needed for build; otherwise minimal overrides

3. Create `packages/shared-types/src/index.ts`:
   - Empty file or single comment: `// Public export surface for @sentimail/shared-types`
   - No exports yet — this ticket only creates the scaffold

4. Run `pnpm install` from workspace root to link the new package

5. Run `pnpm build` from workspace root (or `pnpm turbo build`) — must pass with no TypeScript errors

## Files / Areas to Touch

- `packages/shared-types/package.json` — new file
- `packages/shared-types/tsconfig.json` — new file
- `packages/shared-types/src/index.ts` — new file

## Acceptance Criteria

- `packages/shared-types/package.json` exists with `"name": "@sentimail/shared-types"`, `"type": "module"`, and no runtime dependencies
- `packages/shared-types/tsconfig.json` extends `@sentimail/config`
- `packages/shared-types/src/index.ts` exists and is valid TypeScript (empty or comment-only)
- `import {} from "@sentimail/shared-types"` resolves without error when used from another workspace package
- `pnpm build` (or `pnpm turbo build`) passes from workspace root with no TypeScript errors
- No existing tests are broken (if any tests exist, they must pass)

## Testing Scope

No unit tests required for this ticket. Package scaffolding is verified by build success.

## Boundaries

**✅ Always do without asking:**

- Follow naming conventions from [packages/db/package.json](packages/db/package.json)
- Stay within the files listed above

**⚠️ Ask before doing:**

- Adding any runtime dependencies
- Creating files not listed above
- Modifying `pnpm-workspace.yaml` or `turbo.json`

**🚫 Never do:**

- Commit secrets or credentials
- Modify CI/CD configuration
- Touch authentication logic
- Delete files not explicitly listed
