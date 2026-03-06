import { beforeEach, describe, expect, test, vi } from "vitest";

import { appRouter } from "../routers/index.js";
import { t } from "../index.js";

const ORG_ID = "org_test123";
const SESSION = {
  user: { id: "user_1", email: "test@example.com", name: "Test" },
  session: { id: "sess_1", userId: "user_1", expiresAt: new Date() },
  activeOrganizationId: ORG_ID,
} as const;

/** Queue of return values for where(): either Promise (for list) or { limit } (for upsert/remove) */
type WhereReturn = Promise<unknown[]> | { limit: () => Promise<unknown[]> };

describe("providerConfig", () => {
  let mockPut: ReturnType<typeof vi.fn>;
  let mockDelete: ReturnType<typeof vi.fn>;
  let mockSelect: ReturnType<typeof vi.fn>;
  let mockFrom: ReturnType<typeof vi.fn>;
  let mockWhere: ReturnType<typeof vi.fn>;
  let mockLimit: ReturnType<typeof vi.fn>;
  let mockInsert: ReturnType<typeof vi.fn>;
  let mockValues: ReturnType<typeof vi.fn>;
  let mockOnConflictDoUpdate: ReturnType<typeof vi.fn>;
  let mockDeleteWhere: ReturnType<typeof vi.fn>;
  let whereReturnQueue: WhereReturn[];

  beforeEach(() => {
    mockPut = vi.fn().mockResolvedValue(undefined);
    mockDelete = vi.fn().mockResolvedValue(undefined);
    whereReturnQueue = [];

    mockLimit = vi.fn().mockResolvedValue([]);
    mockWhere = vi.fn().mockImplementation(() => {
      const next = whereReturnQueue.shift();
      if (next) return next;
      return { limit: () => Promise.resolve([]) };
    });
    mockFrom = vi.fn().mockReturnValue({
      where: mockWhere,
      limit: mockLimit,
    });
    mockSelect = vi.fn().mockReturnValue({ from: mockFrom });

    mockOnConflictDoUpdate = vi.fn().mockResolvedValue(undefined);
    mockValues = vi.fn().mockReturnValue({
      onConflictDoUpdate: mockOnConflictDoUpdate,
    });
    mockInsert = vi.fn().mockReturnValue({ values: mockValues });

    mockDeleteWhere = vi.fn().mockResolvedValue(undefined);
  });

  function createCaller(db: Record<string, unknown>, secretStore: Record<string, unknown>) {
    const createCallerFn = t.createCallerFactory(appRouter);
    return createCallerFn({
      session: SESSION,
      db,
      secretStore,
    } as never);
  }

  describe("list", () => {
    test("returns configs with hasApiKey and hasWebhookSecret, never exposes refs", async () => {
      const listRows = [
        {
          id: "cfg_1",
          orgId: ORG_ID,
          provider: "resend",
          defaultFrom: "noreply@example.com",
          isActive: true,
          apiKeyRef: "sentimail/org1/resend/api_key",
          webhookSecretRef: "sentimail/org1/resend/webhook_secret",
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: "cfg_2",
          orgId: ORG_ID,
          provider: "sendgrid",
          defaultFrom: null,
          isActive: false,
          apiKeyRef: null,
          webhookSecretRef: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];
      whereReturnQueue = [Promise.resolve(listRows)];

      const db = {
        select: mockSelect,
        insert: mockInsert,
        delete: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue(undefined) }),
      };
      const secretStore = { put: mockPut, get: vi.fn(), delete: mockDelete };

      const caller = createCaller(db, secretStore);
      const result = await caller.providerConfig.list();

      expect(result).toHaveLength(2);
      expect(result[0]).toMatchObject({
        id: "cfg_1",
        provider: "resend",
        hasApiKey: true,
        hasWebhookSecret: true,
      });
      expect(result[0]).not.toHaveProperty("apiKeyRef");
      expect(result[0]).not.toHaveProperty("webhookSecretRef");

      expect(result[1]).toMatchObject({
        id: "cfg_2",
        provider: "sendgrid",
        hasApiKey: false,
        hasWebhookSecret: false,
      });
    });
  });

  describe("upsert", () => {
    test("writes secrets to Vault and stores refs in DB", async () => {
      whereReturnQueue = [{ limit: () => Promise.resolve([]) }];
      mockOnConflictDoUpdate.mockResolvedValueOnce(undefined);

      const db = {
        select: mockSelect,
        insert: mockInsert,
        delete: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue(undefined) }),
      };
      const secretStore = { put: mockPut, get: vi.fn(), delete: mockDelete };

      const caller = createCaller(db, secretStore);
      const result = await caller.providerConfig.upsert({
        provider: "resend",
        apiKey: "re_secret_key",
        webhookSecret: "whsec_secret",
      });

      expect(result).toEqual({ ok: true });
      expect(mockPut).toHaveBeenCalledWith(
        `sentimail/${ORG_ID}/resend/api_key`,
        "re_secret_key",
      );
      expect(mockPut).toHaveBeenCalledWith(
        `sentimail/${ORG_ID}/resend/webhook_secret`,
        "whsec_secret",
      );
      expect(mockInsert).toHaveBeenCalled();
      expect(mockValues).toHaveBeenCalledWith(
        expect.objectContaining({
          orgId: ORG_ID,
          provider: "resend",
          apiKeyRef: `sentimail/${ORG_ID}/resend/api_key`,
          webhookSecretRef: `sentimail/${ORG_ID}/resend/webhook_secret`,
        }),
      );
    });

    test("upsert then list returns hasApiKey and hasWebhookSecret true", async () => {
      whereReturnQueue = [
        { limit: () => Promise.resolve([]) },
        Promise.resolve([
          {
            id: "cfg_1",
            orgId: ORG_ID,
            provider: "resend",
            defaultFrom: null,
            isActive: true,
            apiKeyRef: `sentimail/${ORG_ID}/resend/api_key`,
            webhookSecretRef: `sentimail/${ORG_ID}/resend/webhook_secret`,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        ]),
      ];
      mockOnConflictDoUpdate.mockResolvedValueOnce(undefined);

      const db = {
        select: mockSelect,
        insert: mockInsert,
        delete: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue(undefined) }),
      };
      const secretStore = { put: mockPut, get: vi.fn(), delete: mockDelete };

      const caller = createCaller(db, secretStore);
      await caller.providerConfig.upsert({
        provider: "resend",
        apiKey: "re_key",
        webhookSecret: "whsec",
      });

      const listResult = await caller.providerConfig.list();
      expect(listResult).toHaveLength(1);
      expect(listResult[0]).toMatchObject({
        hasApiKey: true,
        hasWebhookSecret: true,
      });
      expect(listResult[0]).not.toHaveProperty("apiKeyRef");
      expect(listResult[0]).not.toHaveProperty("webhookSecretRef");
    });
  });

  describe("remove", () => {
    test("deletes from Vault and DB", async () => {
      const existingConfig = {
        id: "cfg_1",
        apiKeyRef: `sentimail/${ORG_ID}/resend/api_key`,
        webhookSecretRef: `sentimail/${ORG_ID}/resend/webhook_secret`,
      };
      whereReturnQueue = [{ limit: () => Promise.resolve([existingConfig]) }];
      mockDeleteWhere.mockResolvedValueOnce(undefined);

      const db = {
        select: mockSelect,
        insert: mockInsert,
        delete: vi.fn().mockReturnValue({ where: mockDeleteWhere }),
      };
      const secretStore = { put: mockPut, get: vi.fn(), delete: mockDelete };

      const caller = createCaller(db, secretStore);
      const result = await caller.providerConfig.remove({ provider: "resend" });

      expect(result).toEqual({ ok: true });
      expect(mockDelete).toHaveBeenCalledWith(`sentimail/${ORG_ID}/resend/api_key`);
      expect(mockDelete).toHaveBeenCalledWith(`sentimail/${ORG_ID}/resend/webhook_secret`);
      expect(mockDeleteWhere).toHaveBeenCalled();
    });

    test("throws NOT_FOUND when config does not exist", async () => {
      whereReturnQueue = [{ limit: () => Promise.resolve([]) }];

      const db = {
        select: mockSelect,
        insert: mockInsert,
        delete: vi.fn().mockReturnValue({ where: vi.fn() }),
      };
      const secretStore = { put: mockPut, get: vi.fn(), delete: mockDelete };

      const caller = createCaller(db, secretStore);

      await expect(caller.providerConfig.remove({ provider: "resend" })).rejects.toMatchObject({
        message: "Provider config not found",
        code: "NOT_FOUND",
      });
      expect(mockDelete).not.toHaveBeenCalled();
    });
  });
});
