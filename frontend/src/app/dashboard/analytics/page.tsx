"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { apiFetch, downloadAuthenticatedFile } from "@/lib/api";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

interface OverviewKpis {
  totalSeats: number;
  assignedSeats: number;
  availableSeats: number;
  physicallyOccupied: number;
  invoicedRevenue: number;
  collectedRevenue: number;
  outstandingFees: number;
  totalExpenses: number;
  operatingProfit: number;
}

export default function AnalyticsPage() {
  const [branchId, setBranchId] = useState("");
  const [kpis, setKpis] = useState<OverviewKpis | null>(null);

  useEffect(() => {
    apiFetch<{ id: string }[]>("/branches")
      .then((b) => {
        if (b[0]) {
          setBranchId(b[0].id);
          return apiFetch<OverviewKpis>(`/analytics/overview?branchId=${b[0].id}`);
        }
        return null;
      })
      .then((d) => {
        if (d) setKpis(d);
      })
      .catch(() => {});
  }, []);

  const financialData = kpis
    ? [
        { name: "Invoiced", amount: Number(kpis.invoicedRevenue) },
        { name: "Collected", amount: Number(kpis.collectedRevenue) },
        { name: "Outstanding", amount: Number(kpis.outstandingFees) },
        { name: "Expenses", amount: Number(kpis.totalExpenses) },
        { name: "Profit", amount: Number(kpis.operatingProfit) },
      ]
    : [];

  return (
    <AppShell title="Analytics & Reports">
      <div className="space-y-6">
        <div className="flex justify-end">
          {branchId && (
            <button
              type="button"
              onClick={() => downloadAuthenticatedFile(`/analytics/export.csv?branchId=${branchId}`, "studyzone-analytics.csv")}
              className="h-8 px-3 rounded-sm border border-border bg-surface text-xs font-medium inline-flex items-center hover:bg-subtle"
            >
              Export CSV Report
            </button>
          )}
        </div>

        <div className="bg-surface border border-border rounded-md p-4">
          <h2 className="text-sm font-semibold mb-4">Financial Breakdown (INR — Real Ledger Data)</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={financialData}>
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="amount" fill="#365C49" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
