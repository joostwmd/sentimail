import type { SecretStore } from "./secret-store.js";
import {
  SecretNotFoundError,
  VaultConnectionError,
  VaultPermissionError,
} from "./errors.js";

const MOUNT_PATH = "secret";
const VAULT_TOKEN_HEADER = "X-Vault-Token";

export interface VaultHttpClientOptions {
  addr: string;
  token: string;
}

/**
 * Vault KV v2 HTTP client. Uses native fetch.
 * - GET /v1/secret/data/{path} for reads
 * - POST /v1/secret/data/{path} with { data: { value } } for writes
 * - DELETE /v1/secret/data/{path} for soft-delete of latest version
 */
export class VaultHttpClient implements SecretStore {
  private readonly baseUrl: string;
  private readonly token: string;

  constructor(opts: VaultHttpClientOptions) {
    const { addr, token } = opts;
    if (!addr || !token) {
      throw new Error("VaultHttpClient requires addr and token");
    }
    this.baseUrl = addr.replace(/\/$/, "");
    this.token = token;
  }

  async get(path: string): Promise<string> {
    const url = `${this.baseUrl}/v1/${MOUNT_PATH}/data/${encodePath(path)}`;
    const res = await this.request(url, { method: "GET" });

    if (res.status === 404) {
      throw new SecretNotFoundError(path);
    }
    if (res.status === 403) {
      throw new VaultPermissionError(path);
    }
    if (!res.ok) {
      await this.throwOnError(res, path, "get");
    }

    const json = (await res.json()) as { data?: { data?: { value?: string } } };
    const value = json.data?.data?.value;
    if (value === undefined) {
      throw new SecretNotFoundError(path);
    }
    return value;
  }

  async put(path: string, value: string): Promise<void> {
    const url = `${this.baseUrl}/v1/${MOUNT_PATH}/data/${encodePath(path)}`;
    const res = await this.request(url, {
      method: "POST",
      body: JSON.stringify({ data: { value } }),
    });

    if (res.status === 403) {
      throw new VaultPermissionError(path);
    }
    if (!res.ok) {
      await this.throwOnError(res, path, "put");
    }
  }

  async delete(path: string): Promise<void> {
    const url = `${this.baseUrl}/v1/${MOUNT_PATH}/data/${encodePath(path)}`;
    const res = await this.request(url, { method: "DELETE" });

    if (res.status === 404) {
      throw new SecretNotFoundError(path);
    }
    if (res.status === 403) {
      throw new VaultPermissionError(path);
    }
    if (!res.ok) {
      await this.throwOnError(res, path, "delete");
    }
  }

  private async request(
    url: string,
    init: RequestInit
  ): Promise<Response> {
    try {
      return await fetch(url, {
        ...init,
        headers: {
          "Content-Type": "application/json",
          [VAULT_TOKEN_HEADER]: this.token,
          ...(init.headers as Record<string, string>),
        },
      });
    } catch (err) {
      throw new VaultConnectionError(
        `Failed to connect to Vault: ${err instanceof Error ? err.message : String(err)}`,
        err
      );
    }
  }

  private async throwOnError(
    res: Response,
    path: string,
    operation: string
  ): Promise<never> {
    if (res.status === 404) {
      throw new SecretNotFoundError(path);
    }
    if (res.status === 403) {
      throw new VaultPermissionError(path);
    }
    const body = await res.text();
    throw new VaultConnectionError(
      `Vault ${operation} failed (${res.status}): ${body || res.statusText}`,
      new Error(body || res.statusText)
    );
  }
}

function encodePath(path: string): string {
  return path
    .split("/")
    .map((s) => encodeURIComponent(s))
    .join("/");
}
