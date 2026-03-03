# SENTIMAIL-015 — Create packages/providers/resend scaffold

## Goal

Create the `packages/providers/resend` package as the first concrete `ProviderAdapter` implementation. Add `resend`, `svix`, and `msw` to the pnpm catalog so they can be referenced centrally—`svix` and `msw` will be used by future providers and test suites.

## Background / Context

- ROADMAP.md Phase 2.1 specifies: init package, install resend SDK, depends on shared-types only
- All Resend SDK calls live in this package and nowhere else—apps never import providers directly
- `svix` is used for webhook verification; catalogued because future providers (Stripe, Clerk, etc.) also use Svix-signed webhooks
- `msw` (Mock Service Worker) is used for contract tests; catalogued for consistent version across packages
- Follow package structure from [packages/email-core/package.json](packages/email-core/package.json) for naming (`@sentimail/{name}`), `type: "module"`, and exports pattern
- The shared tsconfig base lives in [packages/config/tsconfig.base.json](packages/config/tsconfig.base.json)
- pnpm-workspace.yaml already includes `packages/*` — add catalog entries only

## Tech Stack & Constraints

- TypeScript (from catalog)
- pnpm workspaces
- Runtime dependencies: `@sentimail/shared-types`, `resend` (catalog), `svix` (catalog)
- Dev dependencies: `@sentimail/config`, `typescript` (catalog), `msw` (catalog), `vitest` (for future contract tests)
- Extend `@sentimail/config` for tsconfig

## Research Step

Before planning or implementing, use Context7 to fetch current docs for:

- pnpm — catalog syntax and `catalog:` reference in package.json
- Resend — SDK package name and installation

Summarize relevant findings in 3–5 bullet points before proceeding.

## Implementation Plan

1. Add to `pnpm-workspace.yaml` under the `catalog:` section:
   - `resend: ^4.0.0` (or current stable)
   - `svix: ^1.0.0` (or current stable)
   - `msw: ^2.0.0` (or current stable for Node.js)

2. Create `packages/providers/resend/package.json` with:
   - `name: "@sentimail/providers-resend"`
   - `type: "module"`
   - `exports` pointing to `./src/index.ts`
   - `dependencies`: `@sentimail/shared-types: workspace:*`, `resend: catalog:`, `svix: catalog:`
   - `devDependencies`: `@sentimail/config: workspace:*`, `typescript: catalog:`, `msw: catalog:`, `vitest: ^2.1.0`

3. Create `packages/providers/resend/tsconfig.json`:
   - `"extends": "@sentimail/config/tsconfig.base.json"`
   - `"include": ["src/**/*"]`

4. Create `packages/providers/resend/src/index.ts`:
   - Placeholder comment: `// Public export surface for @sentimail/providers-resend`
   - No exports yet — adapter implementation is subsequent tickets

5. Run `pnpm install` from workspace root to link the new package and install catalog deps

6. Run `pnpm build` from workspace root — must pass with no TypeScript errors

## Files / Areas to Touch

- `pnpm-workspace.yaml` — add resend, svix, msw to catalog
- `packages/providers/resend/package.json` — new file
- `packages/providers/resend/tsconfig.json` — new file
- `packages/providers/resend/src/index.ts` — new file

## Acceptance Criteria

- `resend`, `svix`, and `msw` appear in the `catalog:` section of `pnpm-workspace.yaml`
- `packages/providers/resend/package.json` exists with `"name": "@sentimail/providers-resend"`, `"type": "module"`
- Dependencies include `@sentimail/shared-types`, `resend: catalog:`, `svix: catalog:`
- DevDependencies include `msw: catalog:`, `vitest`, `typescript: catalog:`
- `packages/providers/resend/tsconfig.json` extends `@sentimail/config/tsconfig.base.json`
- `packages/providers/resend/src/index.ts` exists and is valid TypeScript
- `import {} from "@sentimail/providers-resend"` resolves without error
- `pnpm build` passes from workspace root with no TypeScript errors

## Testing Scope

No unit tests required for this ticket. Package scaffolding is verified by build success.

## Boundaries

**✅ Always do without asking:**

- Follow naming conventions from [packages/email-core/package.json](packages/email-core/package.json)
- Stay within the files listed above

**⚠️ Ask before doing:**

- Adding dependencies not listed (resend, svix, msw only)
- Creating files not listed above

**🚫 Never do:**

- Commit secrets or credentials
- Modify CI/CD configuration
- Touch authentication logic
- Delete files not explicitly listed
