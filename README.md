# sentimail

This project was created with [Better-T-Stack](https://github.com/AmanVarshney01/create-better-t-stack), a modern TypeScript stack that combines React, TanStack Router, Hono, TRPC, and more.

## Features

- **TypeScript** - For type safety and improved developer experience
- **TanStack Router** - File-based routing with full type safety
- **TailwindCSS** - Utility-first CSS for rapid UI development
- **shadcn/ui** - Reusable UI components
- **Hono** - Lightweight, performant server framework
- **tRPC** - End-to-end type-safe APIs
- **Node.js** - Runtime environment
- **Drizzle** - TypeScript-first ORM
- **PostgreSQL** - Database engine
- **Authentication** - Better-Auth
- **Oxlint** - Oxlint + Oxfmt (linting & formatting)
- **Turborepo** - Optimized monorepo build system

## Getting Started

First, install the dependencies:

```bash
pnpm install
```

## System emails

Sentimail sends internal emails (invites, verification, password reset) using `SYSTEM_FROM_EMAIL` and `SYSTEM_EMAIL_API_KEY`. These bypass the gateway and are sent directly via the Resend adapter. When events flow back via Resend webhooks, the Phase 8 analysis engine treats emails from `SYSTEM_FROM_EMAIL` as trusted — it skips `passedGatewayCheck` and `passedTemplateCheck` to avoid false positives for fraud detection. Phase 7 will add an `is_system` flag to the `sent_emails` table when logging system-originated sends.

## User Access (Invite-only)

Sign-up is **invite-only**. Users cannot self-register without a pending organization invitation. Admins and owners must invite members via the organization UI. Seed admin creation (first-run setup) bypasses this and is created server-side.

## Database Setup

This project uses PostgreSQL with Drizzle ORM.

1. Make sure you have a PostgreSQL database set up.
2. Update your `apps/server/.env` file with your PostgreSQL connection details.

3. Apply the schema to your database:

```bash
pnpm run db:push
```

Then, run the development server:

```bash
pnpm run dev
```

Open [http://localhost:3001](http://localhost:3001) in your browser to see the web application.
The API is running at [http://localhost:3000](http://localhost:3000).

## Git Hooks and Formatting

- Format and lint fix: `pnpm run check`

## Project Structure

```
sentimail/
├── apps/
│   ├── web/         # Frontend application (React + TanStack Router)
│   └── server/      # Backend API (Hono, TRPC)
├── packages/
│   ├── api/         # API layer / business logic
│   ├── auth/        # Authentication configuration & logic
│   └── db/          # Database schema & queries
```

## Documentation

- [Local development — sentimail-client](docs/LOCAL_DEV.md) — Develop and test `@sentimail/client` locally (workspace, `npm pack`, `pnpm link`)

## Available Scripts

- `pnpm run dev`: Start all applications in development mode
- `pnpm run build`: Build all applications
- `pnpm run dev:web`: Start only the web application
- `pnpm run dev:server`: Start only the server
- `pnpm run check-types`: Check TypeScript types across all apps
- `pnpm run db:push`: Push schema changes to database
- `pnpm run db:generate`: Generate database client/types
- `pnpm run db:migrate`: Run database migrations
- `pnpm run db:studio`: Open database studio UI
- `pnpm run check`: Run Oxlint and Oxfmt
- `pnpm run dev:webhook`: Start Hookdeck tunnel for local webhook development

## Webhook development

Test Resend webhooks locally using Hookdeck CLI before the Phase 5 webhook route is implemented.

**Prerequisites:** Gateway running (`pnpm dev:gateway`), Hookdeck CLI (via `pnpm dev:webhook` or global install).

1. **Login (optional but recommended)** — Persists sessions to your account:
   ```bash
   hookdeck login
   ```

2. **Start the gateway:**
   ```bash
   pnpm dev:gateway
   ```

3. **Start the tunnel:** In a separate terminal:
   ```bash
   pnpm dev:webhook
   ```
   Copy the **Event URL** from the CLI output (e.g. `https://hkdk.events/src_xxx`).

4. **Register in Resend:** Resend Dashboard → Webhooks → Add Webhook → paste the Event URL as the endpoint, select events (e.g. `email.sent`, `email.delivered`, `email.bounced`).

5. **Trigger a test:** Send a test email; webhook events will appear in the Hookdeck CLI and hit your local gateway.

**Note:** Replay events from the [Hookdeck dashboard](https://dashboard.hookdeck.com/events/cli) for debugging. Without `hookdeck login`, a temporary guest account is used; set `HOOKDECK_API_KEY` in `.env` for persisted sessions and dashboard access.
