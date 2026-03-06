import type { SecretStore } from "./secret-store.js";
import { VaultHttpClient } from "./vault-client.js";

export function createSecretStore(opts: {
  addr: string;
  token: string;
}): SecretStore {
  return new VaultHttpClient(opts);
}
