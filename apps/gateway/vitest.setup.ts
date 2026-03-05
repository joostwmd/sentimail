/**
 * Sets GATEWAY_SECRET before gateway modules (which validate env on import) are loaded.
 */
process.env.GATEWAY_SECRET =
  process.env.GATEWAY_SECRET ?? "test-secret-at-least-16chars";
