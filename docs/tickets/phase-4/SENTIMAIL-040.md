# SENTIMAIL-040 — Local development flow docs (sentimail-client)

## Goal

Document how to develop and test `@sentimail/client` locally — internal consumption via workspace, building from root, `npm pack` for external testing, and `pnpm link` workflow. Ensure developers can iterate without publishing to npm.

## Background / Context

- ROADMAP Phase 4.8.3: Local dev flow documentation
- sentimail-client is the first publishable package — devs need clear guidance
- Other packages use `workspace:*` and raw TS; client has a build step — order matters
- Common workflows: consume from gateway during development, test as an npm tarball, link into external projects

## Implementation Plan

1. Add `docs/LOCAL_DEV.md` (or a new section in `README.md` if preferred)
   - Title: "Local development — sentimail-client"

2. Document internal consumption:
   - Add `@sentimail/client: "workspace:*"` to consuming app (e.g. gateway) if not already
   - Run `pnpm build` from root — builds all packages including sentimail-client
   - Use `pnpm build --filter @sentimail/client` to build only the client
   - Apps that depend on the client get the built `dist/` via workspace resolution

3. Document external testing:
   - `cd packages/sentimail-client && pnpm build`
   - `npm pack` — produces `sentimail-client-0.0.1.tgz`
   - In an external project: `npm install /path/to/sentimail-client-0.0.1.tgz`

4. Document `pnpm link` workflow:
   - `cd packages/sentimail-client && pnpm link --global`
   - In external project: `pnpm link --global @sentimail/client`
   - Rebuild client after changes; linked project uses the linked dist

5. Mention turbo `--filter`:
   - `pnpm turbo build --filter=@sentimail/client` for client-only build
   - `pnpm turbo build --filter=gateway...` to build gateway and its dependencies (including client)

## Files / Areas to Touch

- `docs/LOCAL_DEV.md` — new file, or `README.md` — new section

## Acceptance Criteria

- Documentation explains workspace consumption, `pnpm build`, and `--filter`
- Documentation explains `npm pack` and how to install the tarball elsewhere
- Documentation explains `pnpm link` for linking to external projects
- Location is discoverable (linked from README or docs index if one exists)

## Testing Scope

N/A — documentation ticket. Optional: manually follow the steps and verify they work.

## Boundaries

**✅ Always do without asking:**

- Stay within docs/ or README
- Do not change code or build config

**⚠️ Ask before doing:**

- Creating a separate docs index if none exists
- Moving content to another doc (e.g. CONTRIBUTING.md)

**🚫 Never do:**

- Add CI or automation scripts (out of scope)
