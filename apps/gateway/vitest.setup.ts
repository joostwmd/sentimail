/**
 * Sets gateway env vars before modules (which validate env on import) are loaded.
 */
process.env.DATABASE_URL =
  process.env.DATABASE_URL ?? "postgresql://postgres:password@localhost:5432/sentimail_test";
process.env.GATEWAY_SECRET =
  process.env.GATEWAY_SECRET ?? "test-secret-at-least-16chars";
process.env.GATEWAY_SERVER_PORT =
  process.env.GATEWAY_SERVER_PORT ?? "3002";
process.env.VAULT_ADDR = process.env.VAULT_ADDR ?? "http://localhost:8200";
process.env.VAULT_TOKEN = process.env.VAULT_TOKEN ?? "test-vault-token";
