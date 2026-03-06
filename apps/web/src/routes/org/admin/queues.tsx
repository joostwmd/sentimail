import { createFileRoute } from "@tanstack/react-router";

import { env } from "@sentimail/env/web";

export const Route = createFileRoute("/org/admin/queues")({
  component: QueuesDashboard,
});

function QueuesDashboard() {
  const queuesUrl = `${env.VITE_SERVER_URL}/admin/queues`;

  return (
    <div className="h-[calc(100vh-4rem)] w-full">
      <iframe
        src={queuesUrl}
        title="Queue Dashboard"
        className="h-full w-full border-0"
        sandbox="allow-same-origin allow-scripts allow-forms"
      />
    </div>
  );
}
