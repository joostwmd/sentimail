/**
 * Email priority levels for queue scheduling.
 * Lower numbers = higher priority.
 *
 * @see docs/EMAIL_MONITORING_SYSTEM_DESIGN.md
 */
export enum EmailPriority {
  /** Security alerts, fraud detection - immediate failover */
  CRITICAL = 0,
  /** Password resets, account verification */
  HIGH = 1,
  /** Order confirmations, receipts */
  NORMAL = 2,
  /** Marketing, newsletters, invites */
  LOW = 3,
}

/**
 * Job data for email analysis queue.
 * Used when scheduling analysis jobs via scheduleAnalysisJob().
 */
export interface AnalysisJobData {
  /** ID of the sent email to analyze */
  sentEmailId: string;
  /** Organization ID */
  orgId: string;
  /** Optional: webhook event IDs to correlate */
  webhookEventIds?: string[];
  /** Optional: additional context for analysis */
  metadata?: Record<string, unknown>;
}
