/**
 * Redis connection configuration for BullMQ queues.
 * Reads from environment variables: REDIS_HOST, REDIS_PORT, REDIS_PASSWORD.
 */

export interface QueueConfig {
  host: string;
  port: number;
  password?: string;
}

/**
 * Creates Redis connection options from environment variables.
 * Used by BullMQ Queue and Worker for connecting to Redis.
 *
 * @returns QueueConfig with host, port, and optional password
 */
export function createQueueConfig(): QueueConfig {
  const host = process.env.REDIS_HOST ?? "localhost";
  const port = parseInt(process.env.REDIS_PORT ?? "6379", 10);
  const password = process.env.REDIS_PASSWORD;

  return {
    host,
    port,
    ...(password && password.length > 0 ? { password } : {}),
  };
}
