# SENTIMAIL-025 — Root docker-compose.yml

## Goal

Move the docker-compose file from `packages/db/` to the project root and structure it so future services (redis in Phase 10, vault in Phase 11, full stack in Phase 12) can be appended without restructuring. Postgres only at this stage.

## Background / Context

- ROADMAP.md Phase 3.8 specifies: `docker-compose.yml` at root, postgres only, verify DB connection
- The compose file currently lives in [packages/db/docker-compose.yml](packages/db/docker-compose.yml) and is used by `packages/db` scripts (`db:start`, `db:stop`, `db:down`, `db:watch`)
- Root-level compose enables a single canonical infra definition; app containers (api, gateway, worker, web) are added in Phase 12
- Reference the existing postgres config for the migration — same image, env, ports, volumes, healthcheck

## Tech Stack & Constraints

- Docker Compose (Compose V2 / `docker compose` CLI)
- Postgres official image
- Root package.json gains `docker:up`, `docker:down`, `docker:logs` — run from project root
- `packages/db` scripts must continue to work via turbo; they will use `-f` to reference the root compose file

## Implementation Plan

1. Create `docker-compose.yml` at the project root:
   - Copy the postgres service config from [packages/db/docker-compose.yml](packages/db/docker-compose.yml)
   - Add commented-out placeholder sections for Phase 10 redis and Phase 11 vault with brief descriptions of what each will provide

2. Delete `packages/db/docker-compose.yml`

3. Update `packages/db/package.json` scripts to reference the root compose file:
   - `db:start`: `docker compose -f ../../docker-compose.yml up -d`
   - `db:stop`: `docker compose -f ../../docker-compose.yml stop`
   - `db:down`: `docker compose -f ../../docker-compose.yml down`
   - `db:watch`: `docker compose -f ../../docker-compose.yml up`

4. Add root-level docker scripts to `package.json`:
   - `docker:up`: `docker compose up -d`
   - `docker:down`: `docker compose down`
   - `docker:logs`: `docker compose logs -f`

5. Update `.env.example` with `DATABASE_URL=postgresql://postgres:password@localhost:5432/sentimail`

6. Verify: run `pnpm docker:up` from root, then `pnpm db:studio` (or connect with psql) to confirm postgres is reachable

## Files / Areas to Touch

- `docker-compose.yml` — new at root
- `packages/db/docker-compose.yml` — deleted
- `packages/db/package.json` — update db:start, db:stop, db:down, db:watch scripts
- `package.json` — add docker:up, docker:down, docker:logs scripts
- `.env.example` — add DATABASE_URL

## Acceptance Criteria

- `docker-compose.yml` exists at project root with postgres service (same config as before)
- Commented placeholder blocks present for redis (Phase 10) and vault (Phase 11)
- `packages/db/docker-compose.yml` deleted
- `pnpm db:start` (via turbo) starts postgres
- `pnpm docker:up` from root starts postgres
- `pnpm docker:down` stops all services
- `.env.example` includes `DATABASE_URL=postgresql://postgres:password@localhost:5432/sentimail`
- `pnpm build` passes
- No TypeScript errors

## Testing Scope

Manual verification: start postgres via docker, connect with drizzle studio or psql. No automated tests required.

## Boundaries

**✅ Always do without asking:**

- Preserve exact postgres config (image, env, ports, volumes, healthcheck)
- Stay within the files listed above
- Use `-f ../../docker-compose.yml` in packages/db scripts (cwd is packages/db when turbo runs them)

**⚠️ Ask before doing:**

- Adding services beyond postgres (redis, vault are placeholders only)
- Changing postgres credentials or port

**🚫 Never do:**

- Commit real credentials
- Add app containers (api, gateway, worker, web) — those are Phase 12
