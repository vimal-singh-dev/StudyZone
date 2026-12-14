"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { apiFetch } from "@/lib/api";

interface NotificationItem {
  id: string;
  channel: string;
  title: string;
  body: string;
  status: string;
  scheduledFor: string;
}

export default function NotificationsPage() {
  const [items, setItems] = useState<NotificationItem[]>([]);

  useEffect(() => {
    apiFetch<NotificationItem[]>("/notifications").then(setItems).catch(() => {});
  }, []);

  return (
    <AppShell title="Fee Reminders & Notifications">
      <div className="bg-surface border border-border rounded-md divide-y divide-border">
        {items.length === 0 ? (
          <div className="p-8 text-center text-xs text-muted">No notifications or fee reminders logged yet.</div>
        ) : (
          items.map((n) => (
            <div key={n.id} className="p-4 flex items-start justify-between gap-4 text-xs">
              <div>
                <div className="font-semibold">{n.title}</div>
                <p className="text-muted mt-0.5">{n.body}</p>
              </div>
              <div className="text-right shrink-0">
                <span className="px-2 py-0.5 rounded-sm bg-subtle font-mono">{n.status}</span>
                <div className="text-[11px] text-muted font-mono mt-1">{n.channel}</div>
              </div>
            </div>
          ))
        )}
      </div>
    </AppShell>
  );
}
