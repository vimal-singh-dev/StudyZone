"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { apiFetch, ApiError } from "@/lib/api";
import { validateEmail, validatePhone } from "@/lib/validation";
import type { FloorElement } from "@/store/floor-editor-store";
import { User, Wrench, CheckCircle2, ArrowRightLeft, X, UserPlus, RefreshCw, Map, LayoutGrid, ZoomIn, ZoomOut } from "lucide-react";

const LiveFloorPlanCanvas = dynamic(() => import("@/components/live-floor-plan-canvas"), {
  ssr: false,
  loading: () => <div className="h-[520px] border border-border rounded-md bg-surface animate-pulse" />,
});

interface LiveAllocation {
  allocationId: string;
  memberId: string;
  memberName: string;
  memberCode: string;
  shiftId: string | null;
  planId: string | null;
  planName: string | null;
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
  xPos: number;
  yPos: number;
  width: number;
  height: number;
  rotation: number;
  hasPower: boolean;
  hasAc: boolean;
  allocations: LiveAllocation[];
}

interface RoomOption {
  id: string;
  name: string;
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

interface PlanOption {
  id: string;
  name: string;
  price: number;
  durationUnit: string;
}

function toLocalDateTimeInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function LiveFloorPlanPage() {
  const [branchId, setBranchId] = useState<string>("");
  const [rooms, setRooms] = useState<RoomOption[]>([]);
  const [roomId, setRoomId] = useState<string>("");
  const [floorElements, setFloorElements] = useState<FloorElement[]>([]);
  const [layoutMode, setLayoutMode] = useState<"actual" | "grid">("actual");
  const [zoom, setZoom] = useState<number>(1);
  const [seats, setSeats] = useState<LiveSeat[]>([]);
  const [members, setMembers] = useState<MemberOption[]>([]);
  const [shifts, setShifts] = useState<ShiftOption[]>([]);
  const [plans, setPlans] = useState<PlanOption[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [selected, setSelected] = useState<LiveSeat | null>(null);

  // Assign / Register-and-Assign state
  const [assignMode, setAssignMode] = useState<"existing" | "register">("existing");
  const [assignMemberId, setAssignMemberId] = useState<string>("");
  const [assignShiftId, setAssignShiftId] = useState<string>("");
  const [assignPlanId, setAssignPlanId] = useState<string>("");
  const [assignStartAt, setAssignStartAt] = useState<string>(() => toLocalDateTimeInput(new Date()));
  const [assignEndAt, setAssignEndAt] = useState<string>(() =>
    toLocalDateTimeInput(new Date(Date.now() + 30 * 86400 * 1000))
  );
  const [regForm, setRegForm] = useState({ fullName: "", mobile: "", email: "", examCategory: "" });

  // Transfer & Change Plan state
  const [transferSeatId, setTransferSeatId] = useState<string>("");
  const [changePlanId, setChangePlanId] = useState<string>("");
  const [msg, setMsg] = useState<string | null>(null);

  async function loadAll(bId?: string, rId?: string) {
    const branches = await apiFetch<{ id: string }[]>("/branches");
    const activeBranch = bId || branchId || branches[0]?.id;
    if (!activeBranch) return;
    setBranchId(activeBranch);

    const tree = await apiFetch<{ floors: { rooms: RoomOption[] }[] }[]>(
      `/workspace/tree?branchId=${activeBranch}`
    ).catch(() => []);
    const flatRooms = tree.flatMap((b) => b.floors.flatMap((f) => f.rooms));
    setRooms(flatRooms);

    const [branchLive, mems, sh, pl] = await Promise.all([
      apiFetch<LiveSeat[]>(`/live-floor?branchId=${activeBranch}`),
      apiFetch<MemberOption[]>(`/members?branchId=${activeBranch}`),
      apiFetch<ShiftOption[]>(`/shifts?branchId=${activeBranch}`),
      apiFetch<PlanOption[]>(`/membership-plans?branchId=${activeBranch}`),
    ]);

    let activeRoom = rId !== undefined ? rId : roomId;
    if (!activeRoom && flatRooms.length > 0) {
      const roomWithSeats = flatRooms.find((r) => branchLive.some((s) => s.roomId === r.id));
      activeRoom = (roomWithSeats || flatRooms[0]).id;
    }
    setRoomId(activeRoom);

    const live = activeRoom ? branchLive.filter((s) => s.roomId === activeRoom) : branchLive;
    setSeats(live);
    setMembers(mems);
    setShifts(sh);
    setPlans(pl);

    if (activeRoom) {
      const fp = await apiFetch<{ elementsJson: string }>(`/floor-plans/room/${activeRoom}`).catch(() => null);
      if (fp?.elementsJson) {
        setFloorElements(JSON.parse(fp.elementsJson) as FloorElement[]);
      } else {
        setFloorElements([]);
      }
    }

    if (selected) {
      setSelected(live.find((s) => s.seatId === selected.seatId) || null);
    }
  }

  useEffect(() => {
    loadAll().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleAssignExisting() {
    if (!selected || !assignMemberId) return;
    setMsg(null);
    try {
      let membershipId: string | null = null;
      if (assignPlanId) {
        const ms = await apiFetch<{ id: string }>("/memberships", {
          method: "POST",
          body: JSON.stringify({
            memberId: assignMemberId,
            planId: assignPlanId,
            shiftId: assignShiftId || null,
          }),
        });
        membershipId = ms.id;
      }
      const startDate = new Date(assignStartAt);
      const endDate = new Date(assignEndAt);
      if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || endDate <= startDate) {
        setMsg("End date & time must be after start date & time.");
        return;
      }
      await apiFetch("/allocations", {
        method: "POST",
        body: JSON.stringify({
          seatId: selected.seatId,
          memberId: assignMemberId,
          membershipId,
          shiftId: assignShiftId || null,
          startAt: startDate.toISOString(),
          endAt: endDate.toISOString(),
        }),
      });
      setMsg(`Assigned seat ${selected.seatCode}.`);
      await loadAll(branchId);
    } catch (err) {
      setMsg(err instanceof ApiError ? err.detail : "Assignment failed");
    }
  }

  async function handleRegisterAndAssign(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setMsg(null);
    const phoneErr = validatePhone(regForm.mobile, true);
    if (phoneErr) {
      setMsg(phoneErr);
      return;
    }
    const emailErr = validateEmail(regForm.email, false);
    if (emailErr) {
      setMsg(emailErr);
      return;
    }
    try {
      const newMember = await apiFetch<MemberOption>("/members", {
        method: "POST",
        body: JSON.stringify({ branchId, ...regForm }),
      });
      let membershipId: string | null = null;
      if (assignPlanId) {
        const ms = await apiFetch<{ id: string }>("/memberships", {
          method: "POST",
          body: JSON.stringify({
            memberId: newMember.id,
            planId: assignPlanId,
            shiftId: assignShiftId || null,
          }),
        });
        membershipId = ms.id;
      }
      const startDate = new Date(assignStartAt);
      const endDate = new Date(assignEndAt);
      if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || endDate <= startDate) {
        setMsg("End date & time must be after start date & time.");
        return;
      }
      await apiFetch("/allocations", {
        method: "POST",
        body: JSON.stringify({
          seatId: selected.seatId,
          memberId: newMember.id,
          membershipId,
          shiftId: assignShiftId || null,
          startAt: startDate.toISOString(),
          endAt: endDate.toISOString(),
        }),
      });
      setRegForm({ fullName: "", mobile: "", email: "", examCategory: "" });
      setMsg(`Registered ${newMember.fullName} and assigned to ${selected.seatCode}.`);
      await loadAll(branchId);
    } catch (err) {
      setMsg(err instanceof ApiError ? err.detail : "Register & assign failed");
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

  async function handleChangePlan(memberId: string, shiftId: string | null) {
    if (!changePlanId) return;
    setMsg(null);
    try {
      await apiFetch("/memberships/change-plan", {
        method: "POST",
        body: JSON.stringify({ memberId, planId: changePlanId, shiftId }),
      });
      setMsg("Membership plan updated.");
      setChangePlanId("");
      await loadAll(branchId);
    } catch (err) {
      setMsg(err instanceof ApiError ? err.detail : "Plan change failed");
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
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {rooms.length > 0 && (
              <select
                value={roomId}
                onChange={(e) => loadAll(branchId, e.target.value)}
                className="h-8 px-2.5 rounded-sm border border-border bg-surface text-xs"
              >
                {rooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            )}
            <div className="flex rounded-sm border border-border overflow-hidden">
              <button
                onClick={() => setLayoutMode("actual")}
                className={`px-2.5 py-1 inline-flex items-center gap-1 text-xs ${
                  layoutMode === "actual" ? "bg-accent text-white font-medium" : "bg-surface text-muted"
                }`}
              >
                <Map className="w-3.5 h-3.5" /> Actual Arrangement
              </button>
              <button
                onClick={() => setLayoutMode("grid")}
                className={`px-2.5 py-1 inline-flex items-center gap-1 text-xs ${
                  layoutMode === "grid" ? "bg-accent text-white font-medium" : "bg-surface text-muted"
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" /> Grid View
              </button>
            </div>
            {layoutMode === "actual" && (
              <div className="flex items-center gap-1">
                <button onClick={() => setZoom((z) => Math.max(0.5, z - 0.15))} className="h-7 w-7 rounded-sm border border-border flex items-center justify-center hover:bg-subtle">
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="font-mono px-1">{Math.round(zoom * 100)}%</span>
                <button onClick={() => setZoom((z) => Math.min(2, z + 0.15))} className="h-7 w-7 rounded-sm border border-border flex items-center justify-center hover:bg-subtle">
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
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
            ) : layoutMode === "actual" ? (
              <LiveFloorPlanCanvas
                elements={floorElements}
                seats={filtered}
                selectedSeatId={selected?.seatId ?? null}
                zoom={zoom}
                onSelectSeat={(seatId) => {
                  const found = seats.find((s) => s.seatId === seatId);
                  if (found) setSelected(found);
                }}
              />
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
                          ? "bg-red-500/10 border-red-400/50 text-error"
                          : isAssigned
                          ? "bg-subtle border-accent/50 text-ink"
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
                Select a seat to register & assign a member, transfer seats, change plan, or mark maintenance.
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
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-semibold text-muted uppercase">Active Allocations</h3>
                    {selected.allocations.map((a) => (
                      <div key={a.allocationId} className="p-2.5 rounded-sm border border-border bg-canvas space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium">{a.memberName}</span>
                          <span className="font-mono text-muted">{a.memberCode}</span>
                        </div>
                        <div className="text-[11px] text-muted space-y-0.5">
                          <div>
                            Current Plan: <span className="font-medium text-ink">{a.planName || "None"}</span>
                          </div>
                          <div>
                            Shift:{" "}
                            <span className="font-medium text-ink">
                              {a.shiftId
                                ? shifts.find((s) => s.id === a.shiftId)?.name || "Shift"
                                : "Full Day"}
                            </span>
                          </div>
                          <div>
                            Time:{" "}
                            <span className="font-mono text-ink">
                              {new Date(a.startAt).toLocaleString([], { dateStyle: "short", timeStyle: "short" })}
                              {" – "}
                              {new Date(a.endAt).toLocaleString([], { dateStyle: "short", timeStyle: "short" })}
                            </span>
                          </div>
                        </div>

                        {/* Transfer Seat */}
                        <div className="flex items-center gap-1.5">
                          <select
                            value={transferSeatId}
                            onChange={(e) => setTransferSeatId(e.target.value)}
                            className="flex-1 h-7 px-2 border border-border rounded-sm bg-surface text-xs"
                          >
                            <option value="">Transfer to seat...</option>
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
                        </div>

                        {/* Change Membership Plan */}
                        <div className="flex items-center gap-1.5">
                          <select
                            value={changePlanId}
                            onChange={(e) => setChangePlanId(e.target.value)}
                            className="flex-1 h-7 px-2 border border-border rounded-sm bg-surface text-xs"
                          >
                            <option value="">Change plan...</option>
                            {plans.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name} (₹{p.price})
                              </option>
                            ))}
                          </select>
                          <button
                            onClick={() => handleChangePlan(a.memberId, a.shiftId)}
                            disabled={!changePlanId}
                            className="h-7 px-2 rounded-sm border border-border text-xs hover:bg-subtle disabled:opacity-40 inline-flex items-center gap-1"
                          >
                            <RefreshCw className="w-3 h-3" /> Plan
                          </button>
                        </div>

                        <button
                          onClick={() => handleRelease(a.allocationId)}
                          className="w-full h-7 rounded-sm border border-border text-xs text-error hover:bg-red-500/10"
                        >
                          Release Seat
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {selected.physicalStatus === "AVAILABLE" && (
                  <div className="space-y-3 border-t border-border pt-3">
                    <div className="flex rounded-sm border border-border overflow-hidden text-xs">
                      <button
                        type="button"
                        onClick={() => setAssignMode("existing")}
                        className={`flex-1 py-1.5 font-medium ${
                          assignMode === "existing" ? "bg-accent text-white" : "bg-surface text-muted hover:text-ink"
                        }`}
                      >
                        Assign Existing
                      </button>
                      <button
                        type="button"
                        onClick={() => setAssignMode("register")}
                        className={`flex-1 py-1.5 font-medium inline-flex items-center justify-center gap-1 ${
                          assignMode === "register" ? "bg-accent text-white" : "bg-surface text-muted hover:text-ink"
                        }`}
                      >
                        <UserPlus className="w-3 h-3" /> Register & Assign
                      </button>
                    </div>

                    {assignMode === "existing" ? (
                      <div className="space-y-2">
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
                          value={assignPlanId}
                          onChange={(e) => setAssignPlanId(e.target.value)}
                          className="w-full h-8 px-2 border border-border rounded-sm bg-surface text-xs"
                        >
                          <option value="">Membership Plan (Optional)</option>
                          {plans.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} — ₹{p.price}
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
                        <div className="grid grid-cols-1 gap-1.5">
                          <label className="text-[11px] text-muted">
                            Start Date &amp; Time
                            <input
                              type="datetime-local"
                              value={assignStartAt}
                              onChange={(e) => setAssignStartAt(e.target.value)}
                              className="mt-0.5 w-full h-8 px-2 border border-border rounded-sm bg-surface text-xs"
                            />
                          </label>
                          <label className="text-[11px] text-muted">
                            End Date &amp; Time
                            <input
                              type="datetime-local"
                              value={assignEndAt}
                              onChange={(e) => setAssignEndAt(e.target.value)}
                              className="mt-0.5 w-full h-8 px-2 border border-border rounded-sm bg-surface text-xs"
                            />
                          </label>
                        </div>
                        <button
                          onClick={handleAssignExisting}
                          disabled={!assignMemberId}
                          className="w-full h-8 rounded-sm bg-accent text-white text-xs font-medium hover:bg-accent-hover disabled:opacity-40"
                        >
                          Assign Seat
                        </button>
                      </div>
                    ) : (
                      <form onSubmit={handleRegisterAndAssign} className="space-y-2">
                        <input
                          required
                          placeholder="Full Name"
                          value={regForm.fullName}
                          onChange={(e) => setRegForm({ ...regForm, fullName: e.target.value })}
                          className="w-full h-8 px-2.5 border border-border rounded-sm bg-surface text-xs"
                        />
                        <input
                          required
                          placeholder="Mobile Number"
                          value={regForm.mobile}
                          onChange={(e) => setRegForm({ ...regForm, mobile: e.target.value })}
                          className="w-full h-8 px-2.5 border border-border rounded-sm bg-surface text-xs"
                        />
                        <input
                          type="email"
                          placeholder="Email (optional)"
                          value={regForm.email}
                          onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                          className="w-full h-8 px-2.5 border border-border rounded-sm bg-surface text-xs"
                        />
                        <select
                          value={assignPlanId}
                          onChange={(e) => setAssignPlanId(e.target.value)}
                          className="w-full h-8 px-2 border border-border rounded-sm bg-surface text-xs"
                        >
                          <option value="">Select Plan (Optional)</option>
                          {plans.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} — ₹{p.price}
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
                        <div className="grid grid-cols-1 gap-1.5">
                          <label className="text-[11px] text-muted">
                            Start Date &amp; Time
                            <input
                              type="datetime-local"
                              value={assignStartAt}
                              onChange={(e) => setAssignStartAt(e.target.value)}
                              className="mt-0.5 w-full h-8 px-2 border border-border rounded-sm bg-surface text-xs"
                            />
                          </label>
                          <label className="text-[11px] text-muted">
                            End Date &amp; Time
                            <input
                              type="datetime-local"
                              value={assignEndAt}
                              onChange={(e) => setAssignEndAt(e.target.value)}
                              className="mt-0.5 w-full h-8 px-2 border border-border rounded-sm bg-surface text-xs"
                            />
                          </label>
                        </div>
                        <button
                          type="submit"
                          className="w-full h-8 rounded-sm bg-accent text-white text-xs font-medium hover:bg-accent-hover"
                        >
                          Register & Assign Seat
                        </button>
                      </form>
                    )}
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
