"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch, ApiError } from "@/lib/api";

interface Member {
  id: string;
  memberCode: string;
  fullName: string;
  mobile: string;
}

export default function ReceptionKioskPage() {
  const [query, setQuery] = useState("");
  const [members, setMembers] = useState<Member[]>([]);
  const [qrToken, setQrToken] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<Member[]>(`/members?q=${encodeURIComponent(query)}`).then(setMembers).catch(() => {});
  }, [query]);

  async function scanQr(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    try {
      const res = await apiFetch<{ checkOutAt: string | null }>("/attendance/scan-qr", {
        method: "POST",
        body: JSON.stringify({ token: qrToken }),
      });
      setQrToken("");
      setMsg(res.checkOutAt ? "Checked OUT via QR." : "Checked IN via QR.");
    } catch (err) {
      setMsg(err instanceof ApiError ? err.detail : "Scan failed");
    }
  }

  async function quickCheck(memberId: string, action: "check-in" | "check-out") {
    setMsg(null);
    try {
      await apiFetch(`/attendance/${action}`, {
        method: "POST",
        body: JSON.stringify({ memberId }),
      });
      setMsg(`Member ${action} successful.`);
    } catch (err) {
      setMsg(err instanceof ApiError ? err.detail : "Failed");
    }
  }

  return (
    <div className="min-h-screen bg-canvas text-ink p-6 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between border-b border-border pb-4">
        <div>
          <h1 className="text-lg font-semibold">Reception Desk Kiosk</h1>
          <p className="text-xs text-muted">Fast member lookup, QR check-in/out, and daily desk operations.</p>
        </div>
        <Link href="/dashboard" className="text-xs font-medium text-accent hover:underline">
          ← Back to Dashboard
        </Link>
      </div>

      {msg && <div className="p-3 rounded-sm bg-surface border border-border text-xs">{msg}</div>}

      <form onSubmit={scanQr} className="bg-surface border border-border rounded-md p-4 flex gap-2">
        <input
          autoFocus
          value={qrToken}
          onChange={(e) => setQrToken(e.target.value)}
          placeholder="Scan QR membership card token..."
          className="flex-1 h-10 px-3 border border-border rounded-sm text-sm font-mono"
        />
        <button type="submit" className="h-10 px-5 rounded-sm bg-accent text-white text-sm font-medium">
          Scan
        </button>
      </form>

      <div className="bg-surface border border-border rounded-md p-4 space-y-3">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Fast lookup by member name, mobile, or ID..."
          className="w-full h-9 px-3 border border-border rounded-sm text-sm"
        />
        <div className="divide-y divide-border">
          {members.slice(0, 10).map((m) => (
            <div key={m.id} className="py-2.5 flex items-center justify-between text-xs">
              <div>
                <span className="font-mono text-muted mr-2">{m.memberCode}</span>
                <span className="font-medium">{m.fullName}</span>
                <span className="text-muted ml-2">{m.mobile}</span>
              </div>
              <div className="flex gap-2">
                <button onClick={() => quickCheck(m.id, "check-in")} className="px-2.5 py-1 rounded-sm bg-accent text-white">In</button>
                <button onClick={() => quickCheck(m.id, "check-out")} className="px-2.5 py-1 rounded-sm border border-border">Out</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
