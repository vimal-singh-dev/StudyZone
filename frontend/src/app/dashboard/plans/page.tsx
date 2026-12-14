"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { apiFetch } from "@/lib/api";

interface Plan {
  id: string;
  name: string;
  durationUnit: string;
  durationValue: number;
  seatMode: string;
  seatTier: string;
  price: number;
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
  const [shiftForm, setShiftForm] = useState({ name: "", startTime: "06:00", endTime: "14:00" });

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
    load().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function addPlan(e: React.FormEvent) {
    e.preventDefault();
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
    await load();
  }

  async function addShift(e: React.FormEvent) {
    e.preventDefault();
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
    await load();
  }

  return (
    <AppShell title="Membership Plans & Shifts">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-surface border border-border rounded-md p-4 space-y-4">
          <h2 className="text-sm font-semibold">Membership Plans</h2>
          <form onSubmit={addPlan} className="grid grid-cols-2 gap-2">
            <input required placeholder="Plan Name (e.g. AC Monthly)" value={planForm.name} onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })} className="h-8 px-2.5 border border-border rounded-sm text-xs col-span-2" />
            <input required type="number" placeholder="Price (INR)" value={planForm.price} onChange={(e) => setPlanForm({ ...planForm, price: e.target.value })} className="h-8 px-2.5 border border-border rounded-sm text-xs" />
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
              <div key={p.id} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <span className="font-medium">{p.name}</span>
                  <span className="text-muted ml-2">({p.durationUnit})</span>
                </div>
                <span className="font-mono font-semibold">₹{p.price}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-surface border border-border rounded-md p-4 space-y-4">
          <h2 className="text-sm font-semibold">Operating Shifts</h2>
          <form onSubmit={addShift} className="grid grid-cols-3 gap-2">
            <input required placeholder="Shift Name" value={shiftForm.name} onChange={(e) => setShiftForm({ ...shiftForm, name: e.target.value })} className="h-8 px-2.5 border border-border rounded-sm text-xs col-span-3" />
            <input required type="time" value={shiftForm.startTime} onChange={(e) => setShiftForm({ ...shiftForm, startTime: e.target.value })} className="h-8 px-2 border border-border rounded-sm text-xs" />
            <input required type="time" value={shiftForm.endTime} onChange={(e) => setShiftForm({ ...shiftForm, endTime: e.target.value })} className="h-8 px-2 border border-border rounded-sm text-xs" />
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
    </AppShell>
  );
}
