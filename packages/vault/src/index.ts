import { env } from "@sentimail/env/shared";
import { createSecretStore } from "./create-secret-store.js";

export type { SecretStore } from "./secret-store.js";
export { VaultHttpClient } from "./vault-client.js";
export type { VaultHttpClientOptions } from "./vault-client.js";
export { createSecretStore } from "./create-secret-store.js";
export {
  SecretNotFoundError,
  VaultPermissionError,
  VaultConnectionError,
} from "./errors.js";

/** Singleton SecretStore, configured via VAULT_ADDR and VAULT_TOKEN from shared env. */
export const secretStore = createSecretStore({
  addr: env.VAULT_ADDR,
  token: env.VAULT_TOKEN,
});
