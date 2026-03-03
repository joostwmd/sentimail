# SENTIMAIL-023 — Add TEST_EMAIL_RECIPIENT env variable

## Goal

Add an optional environment variable `TEST_EMAIL_RECIPIENT` to the server env schema. This is the email address that real test emails are sent to during local development and manual smoke testing. Contract tests (msw) do not use this—it is only for live Resend sends.

## Background / Context

- **Depends on:** None (standalone env change)
- The env package uses `@t3-oss/env-core` with zod validation
- See [packages/env/src/server.ts](packages/env/src/server.ts) for current server env schema
- `MAIL_PROVIDER` and other server vars already exist
- `.env.example` may not exist yet—create or update to document the new variable

## Tech Stack & Constraints

- TypeScript
- zod: `z.string().email().optional()` — validates email format when present, allows absent
- Add to `server` section of createEnv (same as DATABASE_URL, BETTER_AUTH_SECRET, etc.)

## Research Step

Not required — straightforward zod schema addition.

## Implementation Plan

1. Update `packages/env/src/server.ts`:
   - Add `TEST_EMAIL_RECIPIENT: z.string().email().optional()` to the `server` object
   - Place after existing vars (e.g. after MAIL_PROVIDER)

2. Create or update `.env.example` in workspace root:
   - Add `# Address for real test emails during local dev and smoke testing (optional; contract tests use msw)`
   - Add `TEST_EMAIL_RECIPIENT=`
   - Document that it is optional and used when sending real emails to Resend for testing

3. Run `pnpm build` from workspace root — must pass

## Files / Areas to Touch

- `packages/env/src/server.ts` — add TEST_EMAIL_RECIPIENT to server schema
- `.env.example` — create or update with TEST_EMAIL_RECIPIENT and comment

## Acceptance Criteria

- `env.TEST_EMAIL_RECIPIENT` is typed as `string | undefined` when imported from @sentimail/env
- When `TEST_EMAIL_RECIPIENT` is set to a valid email, it parses correctly
- When `TEST_EMAIL_RECIPIENT` is unset or empty, it is `undefined` (optional)
- When `TEST_EMAIL_RECIPIENT` is set to an invalid string (e.g. "not-an-email"), validation fails (createEnv throws or returns error per @t3-oss/env-core behavior)
- `.env.example` documents TEST_EMAIL_RECIPIENT with a clear comment
- `pnpm build` passes
- No TypeScript errors

## Testing Scope

No unit tests required. Validation is exercised by the zod schema; manual verification that env loads correctly is sufficient.

## Boundaries

**✅ Always do without asking:**

- Use zod email validation
- Keep it optional
- Stay within the files listed above

**⚠️ Ask before doing:**

- Making TEST_EMAIL_RECIPIENT required
- Adding to client/env (it is server-only)

**🚫 Never do:**

- Commit actual email addresses in .env.example
- Modify CI/CD configuration to require this variable
