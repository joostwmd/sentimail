/**
 * Sets gateway env vars before modules (which validate env on import) are loaded.
 */
process.env.GATEWAY_SECRET =
  process.env.GATEWAY_SECRET ?? "test-secret-at-least-16chars";
process.env.RESEND_API_KEY = process.env.RESEND_API_KEY ?? "re_test-key";
process.env.GATEWAY_SERVER_PORT =
  process.env.GATEWAY_SERVER_PORT ?? "3002";
