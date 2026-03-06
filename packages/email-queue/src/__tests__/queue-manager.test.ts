import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import type { EmailJobData } from "@sentimail/shared-types";
import {
  EmailQueueManager,
  resetQueueManager,
  getQueueManager,
} from "../queue-manager.js";
import { EmailPriority } from "../types.js";
import type { AnalysisJobData } from "../types.js";

const mockAdd = vi.fn();
const mockClose = vi.fn();

vi.mock("bullmq", () => ({
  Queue: vi.fn().mockImplementation((name: string) => ({
    name,
    add: mockAdd,
    close: mockClose,
  })),
}));

const mockConnection = {
  host: "localhost",
  port: 6379,
};

describe("EmailQueueManager", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAdd.mockResolvedValue({ id: "job-123" });
    mockClose.mockResolvedValue(undefined);
  });

  afterEach(() => {
    resetQueueManager();
  });

  describe("createProviderQueue", () => {
    test("creates queue with correct name for resend", () => {
      const manager = new EmailQueueManager(mockConnection);
      const queue = manager.createProviderQueue("resend");

      expect(queue).toBeDefined();
      expect(queue.name).toBe("email-resend");
    });

    test("creates queue with correct name for sendgrid", () => {
      const manager = new EmailQueueManager(mockConnection);
      const queue = manager.createProviderQueue("sendgrid");

      expect(queue.name).toBe("email-sendgrid");
    });

    test("creates queue with correct name for postmark", () => {
      const manager = new EmailQueueManager(mockConnection);
      const queue = manager.createProviderQueue("postmark");

      expect(queue.name).toBe("email-postmark");
    });

    test("returns cached queue on second call", () => {
      const manager = new EmailQueueManager(mockConnection);
      const q1 = manager.createProviderQueue("resend");
      const q2 = manager.createProviderQueue("resend");

      expect(q1).toBe(q2);
    });

    test("falls back to email-{provider} for unknown provider", () => {
      const manager = new EmailQueueManager(mockConnection);
      const queue = manager.createProviderQueue("custom");

      expect(queue.name).toBe("email-custom");
    });
  });

  describe("getAnalysisQueue", () => {
    test("returns email-analysis queue", () => {
      const manager = new EmailQueueManager(mockConnection);
      const queue = manager.getAnalysisQueue();

      expect(queue.name).toBe("email-analysis");
    });
  });

  describe("getAlertsQueue", () => {
    test("returns alert-processing queue", () => {
      const manager = new EmailQueueManager(mockConnection);
      const queue = manager.getAlertsQueue();

      expect(queue.name).toBe("alert-processing");
    });
  });

  describe("getSecurityQueue", () => {
    test("returns api-key-rotation queue", () => {
      const manager = new EmailQueueManager(mockConnection);
      const queue = manager.getSecurityQueue();

      expect(queue.name).toBe("api-key-rotation");
    });
  });

  describe("scheduleEmailJob", () => {
    test("adds job to correct provider queue with dedupeKey as jobId", async () => {
      const manager = new EmailQueueManager(mockConnection);
      const data: EmailJobData = {
        orgId: "org-1",
        provider: "resend",
        dedupeKey: "dedupe-abc",
        requestId: "req-1",
        payload: {
          from: "a@b.com",
          to: ["c@d.com"],
          subject: "Test",
        },
      };

      const jobId = await manager.scheduleEmailJob(data);

      expect(jobId).toBe("job-123");
      expect(mockAdd).toHaveBeenCalledWith(
        "send-email",
        data,
        expect.objectContaining({
          jobId: "dedupe-abc",
          priority: EmailPriority.NORMAL,
        })
      );
    });

    test("uses custom priority when provided", async () => {
      const manager = new EmailQueueManager(mockConnection);
      const data: EmailJobData = {
        orgId: "org-1",
        provider: "resend",
        dedupeKey: "dedupe-xyz",
        requestId: "req-2",
        payload: { from: "a@b.com", to: ["c@d.com"] },
      };

      await manager.scheduleEmailJob(data, EmailPriority.HIGH);

      expect(mockAdd).toHaveBeenCalledWith(
        "send-email",
        data,
        expect.objectContaining({ priority: EmailPriority.HIGH })
      );
    });
  });

  describe("scheduleAnalysisJob", () => {
    test("adds job to analysis queue with default 30s delay", async () => {
      const manager = new EmailQueueManager(mockConnection);
      const data: AnalysisJobData = {
        sentEmailId: "email-1",
        orgId: "org-1",
      };

      const jobId = await manager.scheduleAnalysisJob(data);

      expect(jobId).toBe("job-123");
      expect(mockAdd).toHaveBeenCalledWith(
        "analyze-email",
        data,
        expect.objectContaining({ delay: 30_000 })
      );
    });

    test("uses custom delay when provided", async () => {
      const manager = new EmailQueueManager(mockConnection);
      const data: AnalysisJobData = {
        sentEmailId: "email-2",
        orgId: "org-1",
      };

      await manager.scheduleAnalysisJob(data, { delay: 5000 });

      expect(mockAdd).toHaveBeenCalledWith(
        "analyze-email",
        data,
        expect.objectContaining({ delay: 5000 })
      );
    });
  });

  describe("getQueuesForBoard", () => {
    test("returns all 6 queues (3 provider + 3 system)", () => {
      const manager = new EmailQueueManager(mockConnection);
      const queues = manager.getQueuesForBoard();

      expect(queues).toHaveLength(6);
      const names = queues.map((q: { name: string }) => q.name);
      expect(names).toContain("email-resend");
      expect(names).toContain("email-sendgrid");
      expect(names).toContain("email-postmark");
      expect(names).toContain("email-analysis");
      expect(names).toContain("alert-processing");
      expect(names).toContain("api-key-rotation");
    });
  });

  describe("close", () => {
    test("closes all queues and clears cache", async () => {
      const manager = new EmailQueueManager(mockConnection);
      manager.getQueuesForBoard();

      await manager.close();

      expect(mockClose).toHaveBeenCalledTimes(6);
    });
  });

  describe("getQueueManager", () => {
    test("returns singleton instance", () => {
      const a = getQueueManager();
      const b = getQueueManager();

      expect(a).toBe(b);
    });

    test("resetQueueManager clears singleton", () => {
      const a = getQueueManager();
      resetQueueManager();
      const b = getQueueManager();

      expect(a).not.toBe(b);
    });
  });
});
