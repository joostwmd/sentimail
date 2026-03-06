/**
 * Sets env vars before modules (which validate env on import) are loaded.
 */
process.env.DATABASE_URL =
  process.env.DATABASE_URL ?? "postgresql://postgres:password@localhost:5432/sentimail_test";
process.env.BETTER_AUTH_SECRET =
  process.env.BETTER_AUTH_SECRET ?? "a".repeat(32);
process.env.BETTER_AUTH_URL =
  process.env.BETTER_AUTH_URL ?? "http://localhost:3000";
process.env.CORS_ORIGIN = process.env.CORS_ORIGIN ?? "http://localhost:5173";
process.env.MAIL_PROVIDER = process.env.MAIL_PROVIDER ?? "resend";
process.env.ADMIN_EMAIL =
  process.env.ADMIN_EMAIL ?? "admin@example.com";
process.env.ADMIN_PASSWORD =
  process.env.ADMIN_PASSWORD ?? "password123";
process.env.ORG_NAME = process.env.ORG_NAME ?? "Test Org";
process.env.SYSTEM_FROM_EMAIL =
  process.env.SYSTEM_FROM_EMAIL ?? "noreply@example.com";
process.env.GATEWAY_URL = process.env.GATEWAY_URL ?? "http://localhost:3002";
process.env.GATEWAY_SECRET =
  process.env.GATEWAY_SECRET ?? "test-secret-at-least-16chars";
