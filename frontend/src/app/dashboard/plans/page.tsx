"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { apiFetch, ApiError } from "@/lib/api";
import { Pencil, Check, X } from "lucide-react";

interface Plan {
  id: string;
  name: string;
  durationUnit: string;
  durationValue: number;
  seatMode: string;
  seatTier: string;
  price: number;
  graceDays: number;
}

interface Shift {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
  crossesMidnight: boolean;
}

export default function PlansAndShiftsPage() {
  const [branchId, setBranchId] = useState("");
  const [plans, setPlans] = useState<Plan[]>([]);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [planForm, setPlanForm] = useState({ name: "", price: "1200", durationUnit: "MONTHLY", seatTier: "STANDARD" });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ name: "", price: "", durationUnit: "MONTHLY", seatTier: "STANDARD" });
  const [shiftForm, setShiftForm] = useState({ name: "", startTime: "06:00", endTime: "14:00" });
  const [msg, setMsg] = useState<string | null>(null);

  async function load() {
    const branches = await apiFetch<{ id: string }[]>("/branches");
    const bId = branchId || branches[0]?.id;
    if (!bId) return;
    setBranchId(bId);
    const [p, s] = await Promise.all([
      apiFetch<Plan[]>(`/membership-plans?branchId=${bId}`),
      apiFetch<Shift[]>(`/shifts?branchId=${bId}`),
    ]);
    setPlans(p);
    setShifts(s);
  }

  useEffect(() => {
    load().catch((err) => {
      if (err instanceof ApiError && err.status === 401) {
        setMsg("Please sign in to manage plans and shifts.");
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function addPlan(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (!branchId) {
      setMsg("No active branch found. Please sign in first.");
      return;
    }
    try {
      await apiFetch("/membership-plans", {
        method: "POST",
        body: JSON.stringify({
          branchId,
          name: planForm.name,
          price: Number(planForm.price),
          durationUnit: planForm.durationUnit,
          seatTier: planForm.seatTier,
        }),
      });
      setPlanForm({ name: "", price: "1200", durationUnit: "MONTHLY", seatTier: "STANDARD" });
      setMsg("Plan added.");
      await load();
    } catch (err) {
      setMsg(err instanceof ApiError ? err.detail : "Failed to add plan");
    }
  }

  function startEdit(p: Plan) {
    setEditingId(p.id);
    setEditForm({
      name: p.name,
      price: String(p.price),
      durationUnit: p.durationUnit,
      seatTier: p.seatTier,
    });
  }

  async function saveEdit(planId: string) {
    setMsg(null);
    try {
      await apiFetch(`/membership-plans/${planId}`, {
        method: "PUT",
        body: JSON.stringify({
          name: editForm.name,
          price: Number(editForm.price),
          durationUnit: editForm.durationUnit,
          seatTier: editForm.seatTier,
        }),
      });
      setEditingId(null);
      setMsg("Plan updated (existing member prices remain locked).");
      await load();
    } catch (err) {
      setMsg(err instanceof ApiError ? err.detail : "Update failed");
    }
  }

  async function addShift(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (!branchId) {
      setMsg("No active branch found. Please sign in first.");
      return;
    }
    try {
      await apiFetch("/shifts", {
        method: "POST",
        body: JSON.stringify({
          branchId,
          name: shiftForm.name,
          startTime: shiftForm.startTime + ":00",
          endTime: shiftForm.endTime + ":00",
        }),
      });
      setShiftForm({ name: "", startTime: "06:00", endTime: "14:00" });
      setMsg("Shift added.");
      await load();
    } catch (err) {
      setMsg(err instanceof ApiError ? err.detail : "Failed to add shift");
    }
  }

  return (
    <AppShell title="Membership Plans & Shifts">
      <div className="space-y-4">
        {msg && <div className="px-3 py-2 rounded-sm bg-surface border border-border text-xs">{msg}</div>}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-surface border border-border rounded-md p-4 space-y-4">
            <h2 className="text-sm font-semibold">Membership Plans</h2>
            <form onSubmit={addPlan} className="grid grid-cols-2 gap-2">
              <input required placeholder="Plan Name (e.g. AC Monthly)" value={planForm.name} onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })} className="h-8 px-2.5 border border-border rounded-sm text-xs col-span-2 bg-surface" />
              <input required type="number" placeholder="Price (INR)" value={planForm.price} onChange={(e) => setPlanForm({ ...planForm, price: e.target.value })} className="h-8 px-2.5 border border-border rounded-sm text-xs bg-surface" />
              <select value={planForm.durationUnit} onChange={(e) => setPlanForm({ ...planForm, durationUnit: e.target.value })} className="h-8 px-2 border border-border rounded-sm text-xs bg-surface">
                <option value="HOURLY">Hourly</option>
                <option value="DAILY">Daily</option>
                <option value="WEEKLY">Weekly</option>
                <option value="MONTHLY">Monthly</option>
                <option value="QUARTERLY">Quarterly</option>
                <option value="ANNUAL">Annual</option>
              </select>
              <button type="submit" className="col-span-2 h-8 rounded-sm bg-accent text-white text-xs font-medium hover:bg-accent-hover">
                Add Plan
              </button>
            </form>
            <div className="divide-y divide-border">
              {plans.map((p) => (
                <div key={p.id} className="py-2.5 text-xs">
                  {editingId === p.id ? (
                    <div className="grid grid-cols-3 gap-2 items-center">
                      <input value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} className="h-7 px-2 border border-border rounded-sm text-xs bg-surface col-span-2" />
                      <input type="number" value={editForm.price} onChange={(e) => setEditForm({ ...editForm, price: e.target.value })} className="h-7 px-2 border border-border rounded-sm text-xs font-mono bg-surface" />
                      <select value={editForm.durationUnit} onChange={(e) => setEditForm({ ...editForm, durationUnit: e.target.value })} className="h-7 px-2 border border-border rounded-sm text-xs bg-surface">
                        <option value="HOURLY">Hourly</option>
                        <option value="DAILY">Daily</option>
                        <option value="WEEKLY">Weekly</option>
                        <option value="MONTHLY">Monthly</option>
                        <option value="QUARTERLY">Quarterly</option>
                        <option value="ANNUAL">Annual</option>
                      </select>
                      <select value={editForm.seatTier} onChange={(e) => setEditForm({ ...editForm, seatTier: e.target.value })} className="h-7 px-2 border border-border rounded-sm text-xs bg-surface">
                        <option value="STANDARD">Standard</option>
                        <option value="AC">AC</option>
                        <option value="CABIN">Cabin</option>
                      </select>
                      <div className="flex justify-end gap-1">
                        <button onClick={() => saveEdit(p.id)} title="Save" className="h-7 px-2 rounded-sm bg-accent text-white inline-flex items-center">
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={() => setEditingId(null)} title="Cancel" className="h-7 px-2 rounded-sm border border-border inline-flex items-center">
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-medium">{p.name}</span>
                        <span className="text-muted ml-2">({p.durationUnit} · {p.seatTier})</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono font-semibold">₹{p.price}</span>
                        <button onClick={() => startEdit(p)} title="Edit Plan" className="text-muted hover:text-accent">
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="bg-surface border border-border rounded-md p-4 space-y-4">
            <h2 className="text-sm font-semibold">Operating Shifts</h2>
            <form onSubmit={addShift} className="grid grid-cols-3 gap-2">
              <input required placeholder="Shift Name" value={shiftForm.name} onChange={(e) => setShiftForm({ ...shiftForm, name: e.target.value })} className="h-8 px-2.5 border border-border rounded-sm text-xs col-span-3 bg-surface" />
              <input required type="time" value={shiftForm.startTime} onChange={(e) => setShiftForm({ ...shiftForm, startTime: e.target.value })} className="h-8 px-2 border border-border rounded-sm text-xs bg-surface" />
              <input required type="time" value={shiftForm.endTime} onChange={(e) => setShiftForm({ ...shiftForm, endTime: e.target.value })} className="h-8 px-2 border border-border rounded-sm text-xs bg-surface" />
              <button type="submit" className="h-8 rounded-sm bg-accent text-white text-xs font-medium hover:bg-accent-hover">
                Add Shift
              </button>
            </form>
            <div className="divide-y divide-border">
              {shifts.map((s) => (
                <div key={s.id} className="py-2.5 flex items-center justify-between text-xs">
                  <span className="font-medium">{s.name}</span>
                  <span className="font-mono text-muted">
                    {s.startTime.slice(0, 5)} – {s.endTime.slice(0, 5)} {s.crossesMidnight ? "(+1d)" : ""}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
