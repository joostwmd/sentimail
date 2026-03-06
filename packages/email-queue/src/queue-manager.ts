import type { Queue } from "bullmq";
import { Queue as BullMQQueue } from "bullmq";
import type { EmailJobData } from "@sentimail/shared-types";
import { createQueueConfig } from "@sentimail/shared-types";
import type { AnalysisJobData } from "./types.js";
import { EmailPriority } from "./types.js";

/** Default job options for provider queues per SENTIMAIL-070 */
const PROVIDER_DEFAULT_JOB_OPTIONS = {
  attempts: 3,
  backoff: { type: "exponential" as const, delay: 2000 },
  removeOnComplete: 100,
  removeOnFail: 50,
};

/** Provider name to queue name mapping */
const PROVIDER_QUEUE_NAMES: Record<string, string> = {
  resend: "email-resend",
  sendgrid: "email-sendgrid",
  postmark: "email-postmark",
};

/** System queue names */
const SYSTEM_QUEUES = {
  analysis: "email-analysis",
  alerts: "alert-processing",
  security: "api-key-rotation",
} as const;

/**
 * Manages BullMQ queues for email sending and system jobs.
 * Creates per-provider queues for rate limit isolation and failover.
 *
 * @see docs/EMAIL_MONITORING_SYSTEM_DESIGN.md
 * @see docs/tickets/phase-9/SENTIMAIL-070.md
 */
export class EmailQueueManager {
  private readonly connection: ReturnType<typeof createQueueConfig>;
  private readonly providerQueues = new Map<string, Queue>();
  private readonly systemQueues = new Map<string, Queue>();

  constructor(connectionOverride?: ReturnType<typeof createQueueConfig>) {
    this.connection = connectionOverride ?? createQueueConfig();
  }

  /**
   * Creates or returns a provider-specific queue.
   *
   * @param provider - Provider name (resend, sendgrid, postmark)
   * @param priority - Optional default job priority (0-3, EmailPriority)
   * @returns Configured BullMQ Queue instance
   */
  createProviderQueue(
    provider: string,
    priority: number = EmailPriority.NORMAL
  ): Queue {
    const cached = this.providerQueues.get(provider);
    if (cached) return cached;

    const queueName = PROVIDER_QUEUE_NAMES[provider] ?? `email-${provider}`;
    const queue = new BullMQQueue(queueName, {
      connection: this.connection,
      defaultJobOptions: {
        ...PROVIDER_DEFAULT_JOB_OPTIONS,
        priority,
      },
    });

    this.providerQueues.set(provider, queue);
    return queue;
  }

  /**
   * Returns the email-analysis system queue.
   */
  getAnalysisQueue(): Queue {
    return this.getSystemQueue(SYSTEM_QUEUES.analysis);
  }

  /**
   * Returns the alert-processing system queue.
   */
  getAlertsQueue(): Queue {
    return this.getSystemQueue(SYSTEM_QUEUES.alerts);
  }

  /**
   * Returns the api-key-rotation system queue.
   */
  getSecurityQueue(): Queue {
    return this.getSystemQueue(SYSTEM_QUEUES.security);
  }

  /**
   * Gets or creates a system queue by name.
   */
  private getSystemQueue(name: string): Queue {
    const cached = this.systemQueues.get(name);
    if (cached) return cached;

    const queue = new BullMQQueue(name, {
      connection: this.connection,
      defaultJobOptions: PROVIDER_DEFAULT_JOB_OPTIONS,
    });

    this.systemQueues.set(name, queue);
    return queue;
  }

  /**
   * Schedules an email send job to the appropriate provider queue.
   *
   * @param data - Email job payload
   * @param priority - EmailPriority (default: NORMAL)
   * @returns Job ID from BullMQ
   */
  async scheduleEmailJob(
    data: EmailJobData,
    priority: EmailPriority = EmailPriority.NORMAL
  ): Promise<string> {
    const queue = this.createProviderQueue(data.provider, priority);
    const job = await queue.add("send-email", data, {
      jobId: data.dedupeKey,
      priority,
    });
    return job.id ?? String(job.id);
  }

  /**
   * Schedules an email analysis job with optional delay.
   *
   * @param data - Analysis job payload
   * @param options - Optional delay in ms (default: 30_000)
   * @returns Job ID from BullMQ
   */
  async scheduleAnalysisJob(
    data: AnalysisJobData,
    options?: { delay?: number }
  ): Promise<string> {
    const queue = this.getAnalysisQueue();
    const delay = options?.delay ?? 30_000;
    const job = await queue.add("analyze-email", data, { delay });
    return job.id ?? String(job.id);
  }

  /**
   * Returns all provider queues (for Bull Board or monitoring).
   */
  getProviderQueues(): Queue[] {
    return Array.from(this.providerQueues.values());
  }

  /**
   * Returns all system queues (for Bull Board or monitoring).
   */
  getSystemQueues(): Queue[] {
    return Array.from(this.systemQueues.values());
  }

  /**
   * Returns all queues managed by this instance.
   */
  getAllQueues(): Queue[] {
    return [...this.getProviderQueues(), ...this.getSystemQueues()];
  }

  /**
   * Returns all queues for Bull Board or monitoring.
   * Ensures all provider and system queues are created.
   */
  getQueuesForBoard(): Queue[] {
    this.createProviderQueue("resend");
    this.createProviderQueue("sendgrid");
    this.createProviderQueue("postmark");
    this.getAnalysisQueue();
    this.getAlertsQueue();
    this.getSecurityQueue();
    return this.getAllQueues();
  }

  /**
   * Closes all queue connections. Call before process exit.
   */
  async close(): Promise<void> {
    const all = this.getAllQueues();
    await Promise.all(all.map((q) => q.close()));
    this.providerQueues.clear();
    this.systemQueues.clear();
  }
}

/** Singleton instance. Create with new EmailQueueManager() for custom config. */
let _instance: EmailQueueManager | null = null;

/**
 * Returns the shared EmailQueueManager instance.
 * Uses createQueueConfig() from env for Redis connection.
 */
export function getQueueManager(): EmailQueueManager {
  if (!_instance) {
    _instance = new EmailQueueManager();
  }
  return _instance;
}

/**
 * Resets the singleton (for tests). Do not use in production.
 */
export function resetQueueManager(): void {
  _instance = null;
}
