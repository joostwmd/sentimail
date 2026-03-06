export type { SecretStore } from "./secret-store.js";
export { VaultHttpClient } from "./vault-client.js";
export type { VaultHttpClientOptions } from "./vault-client.js";
export { createSecretStore } from "./create-secret-store.js";
export {
  SecretNotFoundError,
  VaultPermissionError,
  VaultConnectionError,
} from "./errors.js";
