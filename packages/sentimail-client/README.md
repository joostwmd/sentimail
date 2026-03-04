# @sentimail/client

Sentimail email client for sending transactional emails. (Scaffold — full implementation in Phase 7.)

## Consumption

The gateway app (`apps/gateway`) consumes `@sentimail/client` via `workspace:*` to validate the package contract before Phase 7 implements full send logic. See `apps/gateway/src/index.ts` for a minimal import and instantiation example.
