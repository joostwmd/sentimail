import {
  afterEach,
  beforeEach,
  describe,
  expect,
  test,
  vi,
} from "vitest";
import {
  SecretNotFoundError,
  VaultConnectionError,
  VaultPermissionError,
} from "../errors.js";
import { createSecretStore } from "../create-secret-store.js";
import { VaultHttpClient } from "../vault-client.js";

const VAULT_ADDR = "https://vault.example.com";
const VAULT_TOKEN = "test-token";

describe("VaultHttpClient", () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe("get", () => {
    test("happy path: returns value from data.data.value", async () => {
      fetchMock.mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          data: { data: { value: "secret-value" } },
        }),
      });

      const store = new VaultHttpClient({ addr: VAULT_ADDR, token: VAULT_TOKEN });
      const value = await store.get("my/path");

      expect(value).toBe("secret-value");
      expect(fetchMock).toHaveBeenCalledWith(
        "https://vault.example.com/v1/secret/data/my/path",
        expect.objectContaining({
          method: "GET",
          headers: expect.objectContaining({
            "X-Vault-Token": VAULT_TOKEN,
          }),
        })
      );
    });

    test("404 throws SecretNotFoundError", async () => {
      fetchMock.mockResolvedValue({
        ok: false,
        status: 404,
        text: async () => "not found",
      });

      const store = new VaultHttpClient({ addr: VAULT_ADDR, token: VAULT_TOKEN });

      await expect(store.get("missing/path")).rejects.toThrow(SecretNotFoundError);
      await expect(store.get("missing/path")).rejects.toThrow("missing/path");
    });

    test("403 throws VaultPermissionError", async () => {
      fetchMock.mockResolvedValue({
        ok: false,
        status: 403,
        text: async () => "permission denied",
      });

      const store = new VaultHttpClient({ addr: VAULT_ADDR, token: VAULT_TOKEN });

      await expect(store.get("forbidden/path")).rejects.toThrow(
        VaultPermissionError
      );
      await expect(store.get("forbidden/path")).rejects.toThrow("forbidden/path");
    });

    test("network failure throws VaultConnectionError", async () => {
      fetchMock.mockRejectedValue(new Error("ECONNREFUSED"));

      const store = new VaultHttpClient({ addr: VAULT_ADDR, token: VAULT_TOKEN });

      await expect(store.get("any/path")).rejects.toThrow(VaultConnectionError);
      await expect(store.get("any/path")).rejects.toThrow("Failed to connect");
    });

    test("missing data.data.value throws SecretNotFoundError", async () => {
      fetchMock.mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ data: { data: {} } }),
      });

      const store = new VaultHttpClient({ addr: VAULT_ADDR, token: VAULT_TOKEN });

      await expect(store.get("empty/path")).rejects.toThrow(SecretNotFoundError);
    });
  });

  describe("put", () => {
    test("happy path: POSTs with data.value", async () => {
      fetchMock.mockResolvedValue({
        ok: true,
        status: 200,
      });

      const store = new VaultHttpClient({ addr: VAULT_ADDR, token: VAULT_TOKEN });
      await store.put("my/path", "my-secret");

      expect(fetchMock).toHaveBeenCalledWith(
        "https://vault.example.com/v1/secret/data/my/path",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({ data: { value: "my-secret" } }),
          headers: expect.objectContaining({
            "X-Vault-Token": VAULT_TOKEN,
            "Content-Type": "application/json",
          }),
        })
      );
    });

    test("403 throws VaultPermissionError", async () => {
      fetchMock.mockResolvedValue({
        ok: false,
        status: 403,
        text: async () => "permission denied",
      });

      const store = new VaultHttpClient({ addr: VAULT_ADDR, token: VAULT_TOKEN });

      await expect(store.put("forbidden/path", "val")).rejects.toThrow(
        VaultPermissionError
      );
    });

    test("network failure throws VaultConnectionError", async () => {
      fetchMock.mockRejectedValue(new Error("ECONNREFUSED"));

      const store = new VaultHttpClient({ addr: VAULT_ADDR, token: VAULT_TOKEN });

      await expect(store.put("any/path", "val")).rejects.toThrow(
        VaultConnectionError
      );
    });
  });

  describe("delete", () => {
    test("happy path: DELETEs the path", async () => {
      fetchMock.mockResolvedValue({
        ok: true,
        status: 200,
      });

      const store = new VaultHttpClient({ addr: VAULT_ADDR, token: VAULT_TOKEN });
      await store.delete("my/path");

      expect(fetchMock).toHaveBeenCalledWith(
        "https://vault.example.com/v1/secret/data/my/path",
        expect.objectContaining({
          method: "DELETE",
          headers: expect.objectContaining({
            "X-Vault-Token": VAULT_TOKEN,
          }),
        })
      );
    });

    test("404 throws SecretNotFoundError", async () => {
      fetchMock.mockResolvedValue({
        ok: false,
        status: 404,
        text: async () => "not found",
      });

      const store = new VaultHttpClient({ addr: VAULT_ADDR, token: VAULT_TOKEN });

      await expect(store.delete("missing/path")).rejects.toThrow(
        SecretNotFoundError
      );
    });

    test("403 throws VaultPermissionError", async () => {
      fetchMock.mockResolvedValue({
        ok: false,
        status: 403,
        text: async () => "permission denied",
      });

      const store = new VaultHttpClient({ addr: VAULT_ADDR, token: VAULT_TOKEN });

      await expect(store.delete("forbidden/path")).rejects.toThrow(
        VaultPermissionError
      );
    });

    test("network failure throws VaultConnectionError", async () => {
      fetchMock.mockRejectedValue(new Error("ECONNREFUSED"));

      const store = new VaultHttpClient({ addr: VAULT_ADDR, token: VAULT_TOKEN });

      await expect(store.delete("any/path")).rejects.toThrow(
        VaultConnectionError
      );
    });
  });

  describe("path encoding", () => {
    test("encodes path segments", async () => {
      fetchMock.mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          data: { data: { value: "ok" } },
        }),
      });

      const store = new VaultHttpClient({ addr: VAULT_ADDR, token: VAULT_TOKEN });
      await store.get("path/with/special%20chars");

      expect(fetchMock).toHaveBeenCalledWith(
        "https://vault.example.com/v1/secret/data/path/with/special%2520chars",
        expect.any(Object)
      );
    });
  });
});

describe("createSecretStore", () => {
  test("returns VaultHttpClient instance", () => {
    const store = createSecretStore({
      addr: VAULT_ADDR,
      token: VAULT_TOKEN,
    });

    expect(store).toBeInstanceOf(VaultHttpClient);
    expect(store.get).toBeDefined();
    expect(store.put).toBeDefined();
    expect(store.delete).toBeDefined();
  });
});
