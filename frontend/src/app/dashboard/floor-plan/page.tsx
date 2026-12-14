"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { apiFetch, ApiError } from "@/lib/api";
import { User, Wrench, CheckCircle2, ArrowRightLeft, X } from "lucide-react";

interface LiveAllocation {
  allocationId: string;
  memberId: string;
  memberName: string;
  memberCode: string;
  shiftId: string | null;
  startAt: string;
  endAt: string;
}

interface LiveSeat {
  seatId: string;
  roomId: string;
  seatCode: string;
  seatType: string;
  physicalStatus: string;
  status: string;
  hasPower: boolean;
  hasAc: boolean;
  allocations: LiveAllocation[];
}

interface MemberOption {
  id: string;
  fullName: string;
  memberCode: string;
}

interface ShiftOption {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
}

export default function LiveFloorPlanPage() {
  const [branchId, setBranchId] = useState<string>("");
  const [seats, setSeats] = useState<LiveSeat[]>([]);
  const [members, setMembers] = useState<MemberOption[]>([]);
  const [shifts, setShifts] = useState<ShiftOption[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [selected, setSelected] = useState<LiveSeat | null>(null);
  const [assignMemberId, setAssignMemberId] = useState<string>("");
  const [assignShiftId, setAssignShiftId] = useState<string>("");
  const [transferSeatId, setTransferSeatId] = useState<string>("");
  const [msg, setMsg] = useState<string | null>(null);

  async function loadAll(bId?: string) {
    const branches = await apiFetch<{ id: string }[]>("/branches");
    const activeBranch = bId || branchId || branches[0]?.id;
    if (!activeBranch) return;
    setBranchId(activeBranch);
    const [live, mems, sh] = await Promise.all([
      apiFetch<LiveSeat[]>(`/live-floor?branchId=${activeBranch}`),
      apiFetch<MemberOption[]>(`/members?branchId=${activeBranch}`),
      apiFetch<ShiftOption[]>(`/shifts?branchId=${activeBranch}`),
    ]);
    setSeats(live);
    setMembers(mems);
    setShifts(sh);
    if (selected) {
      setSelected(live.find((s) => s.seatId === selected.seatId) || null);
    }
  }

  useEffect(() => {
    loadAll().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleAssign() {
    if (!selected || !assignMemberId) return;
    setMsg(null);
    try {
      const now = new Date();
      const end = new Date(now.getTime() + 30 * 86400 * 1000);
      await apiFetch("/allocations", {
        method: "POST",
        body: JSON.stringify({
          seatId: selected.seatId,
          memberId: assignMemberId,
          shiftId: assignShiftId || null,
          startAt: now.toISOString(),
          endAt: end.toISOString(),
        }),
      });
      setMsg(`Assigned seat ${selected.seatCode}.`);
      await loadAll(branchId);
    } catch (err) {
      setMsg(err instanceof ApiError ? err.detail : "Assignment failed");
    }
  }

  async function handleRelease(allocationId: string) {
    setMsg(null);
    await apiFetch(`/allocations/${allocationId}/release`, { method: "POST" });
    setMsg("Seat released.");
    await loadAll(branchId);
  }

  async function handleTransfer(allocationId: string) {
    if (!transferSeatId) return;
    setMsg(null);
    try {
      await apiFetch("/allocations/transfer", {
        method: "POST",
        body: JSON.stringify({ allocationId, targetSeatId: transferSeatId, reason: "Manager transfer" }),
      });
      setMsg("Seat transferred.");
      setTransferSeatId("");
      await loadAll(branchId);
    } catch (err) {
      setMsg(err instanceof ApiError ? err.detail : "Transfer failed");
    }
  }

  async function toggleMaintenance(seat: LiveSeat) {
    const next = seat.physicalStatus === "MAINTENANCE" ? "AVAILABLE" : "MAINTENANCE";
    await apiFetch(`/seats/${seat.seatId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ physicalStatus: next }),
    });
    await loadAll(branchId);
  }

  const filtered = seats.filter((s) => statusFilter === "ALL" || s.status === statusFilter);

  return (
    <AppShell title="Live Floor Plan">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-surface border border-border rounded-md p-3">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-medium text-muted">Filter:</span>
            {["ALL", "AVAILABLE", "ASSIGNED", "MAINTENANCE"].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 rounded-sm border text-xs ${
                  statusFilter === st ? "border-accent text-accent bg-subtle font-medium" : "border-border"
                }`}
              >
                {st}
              </button>
            ))}
          </div>
          <div className="text-xs text-muted font-mono">
            Total: {seats.length} · Available: {seats.filter((s) => s.status === "AVAILABLE").length} · Assigned:{" "}
            {seats.filter((s) => s.status === "ASSIGNED").length}
          </div>
        </div>

        {msg && (
          <div className="px-3 py-2 rounded-sm bg-surface border border-border text-xs text-ink">{msg}</div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 bg-surface border border-border rounded-md p-4">
            {filtered.length === 0 ? (
              <div className="py-16 text-center text-xs text-muted">
                No seats published yet. Go to Floor Editor to create and publish your reading room layout.
              </div>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-2.5">
                {filtered.map((seat) => {
                  const isAssigned = seat.status === "ASSIGNED";
                  const isMaint = seat.status === "MAINTENANCE";
                  return (
                    <button
                      key={seat.seatId}
                      onClick={() => setSelected(seat)}
                      className={`p-3 rounded-sm border text-left transition-colors ${
                        selected?.seatId === seat.seatId ? "ring-2 ring-accent" : ""
                      } ${
                        isMaint
                          ? "bg-red-50/70 border-red-300 text-error"
                          : isAssigned
                          ? "bg-subtle border-accent/40 text-ink"
                          : "bg-surface border-border hover:bg-subtle/60"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-semibold">{seat.seatCode}</span>
                        {isMaint ? (
                          <Wrench className="w-3.5 h-3.5 text-error" />
                        ) : isAssigned ? (
                          <User className="w-3.5 h-3.5 text-accent" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5 text-success" />
                        )}
                      </div>
                      <div className="mt-1.5 text-[11px] text-muted truncate">
                        {isMaint
                          ? "Maintenance"
                          : isAssigned
                          ? seat.allocations.map((a) => a.memberName).join(", ")
                          : "Available"}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="bg-surface border border-border rounded-md p-4">
            {!selected ? (
              <div className="py-12 text-center text-xs text-muted">
                Select a seat to view details, assign a member, transfer, or mark maintenance.
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <div>
                    <h2 className="text-sm font-semibold font-mono">{selected.seatCode}</h2>
                    <p className="text-xs text-muted">
                      {selected.seatType} · {selected.status}
                    </p>
                  </div>
                  <button onClick={() => setSelected(null)} className="text-muted hover:text-ink">
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {selected.allocations.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold text-muted uppercase">Active Allocations</h3>
                    {selected.allocations.map((a) => (
                      <div key={a.allocationId} className="p-2.5 rounded-sm border border-border bg-canvas space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium">{a.memberName}</span>
                          <span className="font-mono text-muted">{a.memberCode}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <select
                            value={transferSeatId}
                            onChange={(e) => setTransferSeatId(e.target.value)}
                            className="flex-1 h-7 px-2 border border-border rounded-sm bg-surface text-xs"
                          >
                            <option value="">Transfer to...</option>
                            {seats
                              .filter((s) => s.seatId !== selected.seatId && s.status === "AVAILABLE")
                              .map((s) => (
                                <option key={s.seatId} value={s.seatId}>
                                  {s.seatCode}
                                </option>
                              ))}
                          </select>
                          <button
                            onClick={() => handleTransfer(a.allocationId)}
                            disabled={!transferSeatId}
                            className="h-7 px-2 rounded-sm border border-border text-xs hover:bg-subtle disabled:opacity-40 inline-flex items-center gap-1"
                          >
                            <ArrowRightLeft className="w-3 h-3" /> Move
                          </button>
                          <button
                            onClick={() => handleRelease(a.allocationId)}
                            className="h-7 px-2 rounded-sm border border-border text-xs text-error hover:bg-red-50"
                          >
                            Release
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {selected.physicalStatus === "AVAILABLE" && (
                  <div className="space-y-2.5 border-t border-border pt-3">
                    <h3 className="text-xs font-semibold text-muted uppercase">Assign Member</h3>
                    <select
                      value={assignMemberId}
                      onChange={(e) => setAssignMemberId(e.target.value)}
                      className="w-full h-8 px-2 border border-border rounded-sm bg-surface text-xs"
                    >
                      <option value="">Select member...</option>
                      {members.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.fullName} ({m.memberCode})
                        </option>
                      ))}
                    </select>
                    <select
                      value={assignShiftId}
                      onChange={(e) => setAssignShiftId(e.target.value)}
                      className="w-full h-8 px-2 border border-border rounded-sm bg-surface text-xs"
                    >
                      <option value="">Full Day (No specific shift)</option>
                      {shifts.map((sh) => (
                        <option key={sh.id} value={sh.id}>
                          {sh.name} ({sh.startTime.slice(0, 5)}–{sh.endTime.slice(0, 5)})
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={handleAssign}
                      disabled={!assignMemberId}
                      className="w-full h-8 rounded-sm bg-accent text-white text-xs font-medium hover:bg-accent-hover disabled:opacity-40"
                    >
                      Assign Seat
                    </button>
                  </div>
                )}

                <div className="border-t border-border pt-3">
                  <button
                    onClick={() => toggleMaintenance(selected)}
                    className="w-full h-8 rounded-sm border border-border text-xs hover:bg-subtle"
                  >
                    {selected.physicalStatus === "MAINTENANCE" ? "Mark Available" : "Mark Under Maintenance"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
