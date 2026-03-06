import { createBullBoard } from "@bull-board/api";
import { BullMQAdapter } from "@bull-board/api/bullMQAdapter";
import { HonoAdapter } from "@bull-board/hono";
import type { Hono } from "hono";
import { serveStatic } from "@hono/node-server/serve-static";
import { getQueueManager } from "@sentimail/email-queue";

/**
 * Sets up Bull Board and returns the router to mount.
 * Uses queues from @sentimail/email-queue (all 6: provider + system).
 *
 * @see docs/EMAIL_MONITORING_SYSTEM_DESIGN.md
 */
export function setupBullBoard(): { router: Hono } {
  const manager = getQueueManager();
  const queues = manager.getQueuesForBoard();

  const serverAdapter = new HonoAdapter(serveStatic);
  serverAdapter.setBasePath("/admin/queues");

  createBullBoard({
    queues: queues.map((q) => new BullMQAdapter(q)),
    serverAdapter,
  });

  return { router: serverAdapter.registerPlugin() };
}
