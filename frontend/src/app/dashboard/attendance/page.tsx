"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { apiFetch, ApiError, downloadAuthenticatedFile } from "@/lib/api";

interface AttendanceRecord {
  id: string;
  memberId: string;
  checkInAt: string;
  checkOutAt: string | null;
  durationMinutes: number | null;
  method: string;
}

interface Member {
  id: string;
  fullName: string;
  memberCode: string;
}

export default function AttendancePage() {
  const [branchId, setBranchId] = useState("");
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [selectedMember, setSelectedMember] = useState("");
  const [qrToken, setQrToken] = useState("");
  const [issuedCard, setIssuedCard] = useState<{ cardId: string; cardNumber: string; qrToken: string } | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  async function load() {
    const branches = await apiFetch<{ id: string }[]>("/branches");
    const bId = branchId || branches[0]?.id;
    if (!bId) return;
    setBranchId(bId);
    const [att, mems] = await Promise.all([
      apiFetch<AttendanceRecord[]>(`/attendance?branchId=${bId}`),
      apiFetch<Member[]>(`/members?branchId=${bId}`),
    ]);
    setRecords(att);
    setMembers(mems);
  }

  useEffect(() => {
    load().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleManual(type: "check-in" | "check-out") {
    if (!selectedMember) return;
    setMsg(null);
    try {
      await apiFetch(`/attendance/${type}`, {
        method: "POST",
        body: JSON.stringify({ memberId: selectedMember }),
      });
      setMsg(`Member ${type} recorded.`);
      await load();
    } catch (err) {
      setMsg(err instanceof ApiError ? err.detail : "Action failed");
    }
  }

  async function handleScanQr(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    try {
      await apiFetch("/attendance/scan-qr", {
        method: "POST",
        body: JSON.stringify({ token: qrToken }),
      });
      setQrToken("");
      setMsg("QR scan processed.");
      await load();
    } catch (err) {
      setMsg(err instanceof ApiError ? err.detail : "Invalid QR");
    }
  }

  async function handleIssueCard() {
    if (!selectedMember) return;
    const res = await apiFetch<{ cardId: string; cardNumber: string; qrToken: string }>("/cards/issue", {
      method: "POST",
      body: JSON.stringify({ memberId: selectedMember, validDays: 30 }),
    });
    setIssuedCard(res);
    setMsg(`Issued card ${res.cardNumber}`);
  }

  return (
    <AppShell title="Attendance & QR Membership Cards">
      <div className="space-y-6">
        {msg && <div className="px-3 py-2 rounded-sm bg-surface border border-border text-xs">{msg}</div>}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-surface border border-border rounded-md p-4 space-y-3">
            <h2 className="text-sm font-semibold">Manual Attendance & Card Issuance</h2>
            <select value={selectedMember} onChange={(e) => setSelectedMember(e.target.value)} className="w-full h-8 px-2 border border-border rounded-sm text-xs bg-surface">
              <option value="">Select member...</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>{m.fullName} ({m.memberCode})</option>
              ))}
            </select>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => handleManual("check-in")} className="h-8 px-3 rounded-sm bg-accent text-white text-xs font-medium">Check In</button>
              <button onClick={() => handleManual("check-out")} className="h-8 px-3 rounded-sm border border-border text-xs font-medium hover:bg-subtle">Check Out</button>
              <button onClick={handleIssueCard} className="h-8 px-3 rounded-sm border border-border text-xs font-medium hover:bg-subtle">Issue QR Card</button>
            </div>
            {issuedCard && (
              <div className="p-3 rounded-sm bg-canvas border border-border text-xs space-y-1">
                <div className="font-mono font-semibold">{issuedCard.cardNumber}</div>
                <div className="font-mono text-[11px] break-all text-muted">{issuedCard.qrToken}</div>
                <button
                  type="button"
                  onClick={() =>
                    downloadAuthenticatedFile(
                      `/cards/${issuedCard.cardId}/pdf?token=${encodeURIComponent(issuedCard.qrToken)}`,
                      `card-${issuedCard.cardNumber}.pdf`
                    )
                  }
                  className="text-accent hover:underline inline-block mt-1"
                >
                  Download CR80 Card PDF →
                </button>
              </div>
            )}
          </div>

          <form onSubmit={handleScanQr} className="bg-surface border border-border rounded-md p-4 space-y-3">
            <h2 className="text-sm font-semibold">QR Scanner Input</h2>
            <input
              required
              value={qrToken}
              onChange={(e) => setQrToken(e.target.value)}
              placeholder="Paste or scan SZCARD:... token"
              className="w-full h-8 px-2.5 border border-border rounded-sm text-xs font-mono"
            />
            <button type="submit" className="h-8 px-4 rounded-sm bg-accent text-white text-xs font-medium">
              Process QR Scan
            </button>
          </form>
        </div>

        <div className="bg-surface border border-border rounded-md overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-subtle border-b border-border text-left text-muted">
              <tr>
                <th className="p-3">Member ID</th>
                <th className="p-3">Method</th>
                <th className="p-3">Check In</th>
                <th className="p-3">Check Out</th>
                <th className="p-3">Duration</th>
              </tr>
            </thead>
            <tbody>
              {records.map((r) => {
                const mem = members.find((m) => m.id === r.memberId);
                return (
                  <tr key={r.id} className="border-b border-border">
                    <td className="p-3">
                      <span className="font-medium">{mem ? mem.fullName : r.memberId.slice(0, 8)}</span>
                      {mem && <span className="font-mono text-muted ml-1.5">({mem.memberCode})</span>}
                    </td>
                    <td className="p-3">{r.method}</td>
                    <td className="p-3 font-mono">{new Date(r.checkInAt).toLocaleString()}</td>
                    <td className="p-3 font-mono">{r.checkOutAt ? new Date(r.checkOutAt).toLocaleString() : "Active"}</td>
                    <td className="p-3 font-mono">{r.durationMinutes ? `${r.durationMinutes} min` : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
