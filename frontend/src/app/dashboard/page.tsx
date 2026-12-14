"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { apiFetch } from "@/lib/api";

interface OverviewKpis {
  totalSeats: number;
  assignedSeats: number;
  availableSeats: number;
  maintenanceSeats: number;
  physicallyOccupied: number;
  totalMembers: number;
  invoicedRevenue: number;
  collectedRevenue: number;
  outstandingFees: number;
  totalExpenses: number;
  operatingProfit: number;
}

export default function DashboardOverviewPage() {
  const [kpis, setKpis] = useState<OverviewKpis | null>(null);
  const [branchName, setBranchName] = useState<string>("");

  useEffect(() => {
    async function load() {
      const branches = await apiFetch<{ id: string; name: string }[]>("/branches");
      if (branches.length === 0) return;
      setBranchName(branches[0].name);
      const data = await apiFetch<OverviewKpis>(`/analytics/overview?branchId=${branches[0].id}`);
      setKpis(data);
    }
    load().catch(() => {});
  }, []);

  return (
    <AppShell title={branchName ? `Overview — ${branchName}` : "Workspace Overview"}>
      <div className="space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <KpiCell label="Total Seats" value={kpis ? String(kpis.totalSeats) : "—"} />
          <KpiCell label="Available Seats" value={kpis ? String(kpis.availableSeats) : "—"} />
          <KpiCell label="Assigned Seats" value={kpis ? String(kpis.assignedSeats) : "—"} />
          <KpiCell label="Checked In Now" value={kpis ? String(kpis.physicallyOccupied) : "—"} />
          <KpiCell label="Active Members" value={kpis ? String(kpis.totalMembers) : "—"} />
          <KpiCell label="Collected Revenue" value={kpis ? `₹${kpis.collectedRevenue}` : "—"} />
          <KpiCell label="Outstanding Fees" value={kpis ? `₹${kpis.outstandingFees}` : "—"} />
          <KpiCell label="Operating Profit" value={kpis ? `₹${kpis.operatingProfit}` : "—"} />
        </div>

        <div className="bg-surface border border-border rounded-md p-4">
          <h2 className="text-sm font-semibold mb-3">Quick Operations</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <Link href="/dashboard/editor" className="p-3 border border-border rounded-sm hover:bg-subtle font-medium transition-colors">
              1. Design Floor Plan →
            </Link>
            <Link href="/dashboard/members" className="p-3 border border-border rounded-sm hover:bg-subtle font-medium transition-colors">
              2. Register Member →
            </Link>
            <Link href="/dashboard/floor-plan" className="p-3 border border-border rounded-sm hover:bg-subtle font-medium transition-colors">
              3. Assign Seat →
            </Link>
            <Link href="/dashboard/billing" className="p-3 border border-border rounded-sm hover:bg-subtle font-medium transition-colors">
              4. Collect Fee →
            </Link>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function KpiCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-surface border border-border rounded-md p-4">
      <div className="text-[11px] text-muted uppercase tracking-[0.08em]">{label}</div>
      <div className="mt-1.5 text-xl font-semibold font-mono tabular-nums text-ink">{value}</div>
    </div>
  );
}
