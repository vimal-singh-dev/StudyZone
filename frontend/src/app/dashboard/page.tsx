"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { apiFetch } from "@/lib/api";
import { Activity, Clock, Users, VolumeX, Zap, Sparkles, CheckCircle2, TrendingUp } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

interface ZoneSummary {
  name: string;
  totalSeats: number;
  occupiedSeats: number;
  availableSeats: number;
  occupancyPct: number;
}

interface WaveBucket {
  period: string;
  checkIns: number;
}

interface TrendPoint {
  date: string;
  hours: number;
}

interface DashboardHub {
  totalSeats: number;
  assignedSeats: number;
  availableSeats: number;
  overallOccupancyPct: number;
  silentZoneUsagePct: number;
  avgSessionHours: number;
  activeCheckIns: number;
  focusScore: number;
  zones: ZoneSummary[];
  hourlyWave: WaveBucket[];
  thirtyDayTrend: TrendPoint[];
}

export default function DashboardOverviewPage() {
  const [hub, setHub] = useState<DashboardHub | null>(null);
  const [branchName, setBranchName] = useState<string>("");

  useEffect(() => {
    async function load() {
      const branches = await apiFetch<{ id: string; name: string }[]>("/branches");
      if (branches.length === 0) return;
      setBranchName(branches[0].name);
      const data = await apiFetch<DashboardHub>(`/analytics/dashboard?branchId=${branches[0].id}`);
      setHub(data);
    }
    load().catch(() => {});
  }, []);

  const zones = hub?.zones ?? [];
  const peakPeriod = hub?.hourlyWave.reduce(
    (best, cur) => (cur.checkIns > best.checkIns ? cur : best),
    { period: "MORNING", checkIns: 0 }
  );

  return (
    <AppShell title={branchName ? `Study Hub — ${branchName}` : "Study Hub"}>
      <div className="space-y-5">
        {/* Top Section: Left KPI Stack + Center Study Hub + Right Zone Nodes */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Left Column: Live Study Metrics */}
          <div className="lg:col-span-3 space-y-2.5">
            <MetricCard
              icon={<Activity className="w-4 h-4 text-accent" />}
              label="OVERALL OCCUPANCY"
              value={hub ? `${hub.overallOccupancyPct}%` : "—"}
              sub={hub ? `${hub.assignedSeats} / ${hub.totalSeats} seats` : undefined}
            />
            <MetricCard
              icon={<VolumeX className="w-4 h-4 text-indigo-400" />}
              label="SILENT ZONE USAGE"
              value={hub ? `${hub.silentZoneUsagePct}%` : "—"}
            />
            <MetricCard
              icon={<Clock className="w-4 h-4 text-accent" />}
              label="AVG. SESSION DURATION"
              value={hub ? `${hub.avgSessionHours} hrs` : "—"}
            />
            <MetricCard
              icon={<Users className="w-4 h-4 text-success" />}
              label="ACTIVE CHECK-INS"
              value={hub ? String(hub.activeCheckIns) : "—"}
            />
            <MetricCard
              icon={<Zap className="w-4 h-4 text-purple-400" />}
              label="FOCUS SCORE"
              value={hub ? `${hub.focusScore}/100` : "—"}
            />
          </div>

          {/* Center & Right: Study Zone Hub + Radiating Zone Connectors */}
          <div className="lg:col-span-9 bg-surface border border-border rounded-md p-5 flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden">
            {/* Center Circular Ring */}
            <div className="flex-1 flex flex-col items-center justify-center py-4">
              <div className="relative w-52 h-52 rounded-full border-2 border-accent/60 cyber-ring-glow flex flex-col items-center justify-center text-center p-4">
                <div className="text-[11px] uppercase tracking-[0.08em] text-muted">
                  STUDY HUB — LIVE CAPACITY
                </div>
                <div className="mt-1 text-3xl font-bold font-mono tabular-nums text-ink">
                  {hub ? `${hub.overallOccupancyPct}%` : "0%"}
                </div>
                <div className="mt-1 text-xs font-mono text-success">
                  {hub ? `${hub.availableSeats} seats open` : "No seats published"}
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2 text-xs">
                <Link href="/dashboard/floor-plan" className="px-3 py-1.5 rounded-sm bg-accent text-white font-medium hover:bg-accent-hover">
                  Live Floor Plan
                </Link>
                <Link href="/dashboard/editor" className="px-3 py-1.5 rounded-sm border border-border hover:bg-subtle">
                  Floor Editor
                </Link>
              </div>
            </div>

            {/* Subtle Curved SVG Connector Lines (Desktop) */}
            <svg className="hidden md:block w-16 h-64 shrink-0 text-accent/40" viewBox="0 0 64 256" fill="none">
              <path d="M 0 128 C 32 128, 32 28, 64 28" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 3" />
              <path d="M 0 128 C 32 128, 32 84, 64 84" stroke="currentColor" strokeWidth="1.5" />
              <path d="M 0 128 L 64 128" stroke="currentColor" strokeWidth="1.5" />
              <path d="M 0 128 C 32 128, 32 172, 64 172" stroke="currentColor" strokeWidth="1.5" />
              <path d="M 0 128 C 32 128, 32 228, 64 228" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 3" />
            </svg>

            {/* Right: Individual Study Zones */}
            <div className="w-full md:w-72 space-y-2.5">
              <div className="text-[11px] uppercase tracking-[0.08em] text-muted mb-1">
                ZONE AVAILABILITY
              </div>
              {zones.length === 0 ? (
                <div className="p-4 rounded-sm border border-border bg-canvas text-xs text-muted">
                  Publish seats in the Floor Editor to see live zone capacity.
                </div>
              ) : (
                zones.slice(0, 5).map((z) => (
                  <div
                    key={z.name}
                    className="p-2.5 rounded-sm border border-border bg-canvas/70 flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-2.5 h-2.5 rounded-full ${
                          z.availableSeats > 0 ? "bg-success cyber-glow" : "bg-warning"
                        }`}
                      />
                      <span className="font-medium text-ink">{z.name}</span>
                    </div>
                    <span className="font-mono text-muted">
                      {z.availableSeats}/{z.totalSeats} open
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Middle Section: Hourly Occupancy Wave */}
        <div className="bg-surface border border-border rounded-md p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[11px] uppercase tracking-[0.08em] text-muted font-semibold">
              HOURLY OCCUPANCY WAVE (CHECK-INS BY PERIOD)
            </h2>
            <span className="text-xs font-mono text-accent">REAL ATTENDANCE DATA</span>
          </div>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={hub?.hourlyWave ?? []}>
                <defs>
                  <linearGradient id="waveGrad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#9333EA" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#00D4FF" stopOpacity={0.35} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="period" tick={{ fontSize: 11, fill: "#94A3B8" }} />
                <YAxis tick={{ fontSize: 11, fill: "#94A3B8" }} allowDecimals={false} />
                <Tooltip />
                <Area type="monotone" dataKey="checkIns" stroke="#00D4FF" strokeWidth={2} fill="url(#waveGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Bottom Section: 3-Column Analytics */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* 1. Top Booked Zones */}
          <div className="bg-surface border border-border rounded-md p-4 space-y-3">
            <h2 className="text-[11px] uppercase tracking-[0.08em] text-muted font-semibold">
              TOP BOOKED ZONES
            </h2>
            {zones.length === 0 ? (
              <p className="text-xs text-muted py-4">No zone utilization data yet.</p>
            ) : (
              zones.slice(0, 5).map((z) => (
                <div key={z.name} className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="font-medium">{z.name}</span>
                    <span className="font-mono text-muted">{z.occupancyPct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-subtle overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.min(100, z.occupancyPct)}%`,
                        background: "linear-gradient(90deg, #9333EA, #00D4FF)",
                      }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>

          {/* 2. 30-Day Study Hours Trend */}
          <div className="bg-surface border border-border rounded-md p-4">
            <h2 className="text-[11px] uppercase tracking-[0.08em] text-muted font-semibold mb-3">
              30-DAY STUDY HOURS TREND
            </h2>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={hub?.thirtyDayTrend ?? []}>
                  <defs>
                    <linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#00D4FF" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="#00D4FF" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#94A3B8" }} minTickGap={20} />
                  <YAxis tick={{ fontSize: 10, fill: "#94A3B8" }} />
                  <Tooltip />
                  <Area type="monotone" dataKey="hours" stroke="#00D4FF" strokeWidth={2} fill="url(#trendGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 3. Live Zone Insights */}
          <div className="bg-surface border border-border rounded-md p-4 space-y-3">
            <h2 className="text-[11px] uppercase tracking-[0.08em] text-muted font-semibold">
              LIVE ZONE INSIGHTS
            </h2>
            <div className="space-y-3 text-xs">
              <InsightRow
                icon={<TrendingUp className="w-3.5 h-3.5 text-accent" />}
                title="Peak Attendance Period"
                detail={peakPeriod ? `${peakPeriod.period} (${peakPeriod.checkIns} check-ins)` : "No check-ins yet"}
              />
              <InsightRow
                icon={<Sparkles className="w-3.5 h-3.5 text-purple-400" />}
                title="Silent / Cabin Utilization"
                detail={hub ? `${hub.silentZoneUsagePct}% of silent & cabin desks assigned` : "—"}
              />
              <InsightRow
                icon={<CheckCircle2 className="w-3.5 h-3.5 text-success" />}
                title="Immediate Availability"
                detail={hub ? `${hub.availableSeats} seats ready for instant assignment` : "—"}
              />
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function MetricCard({
  icon,
  label,
  value,
  sub,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div className="bg-surface border border-border rounded-md px-3.5 py-2.5 flex items-center justify-between gap-3">
      <div>
        <div className="text-[11px] uppercase tracking-[0.08em] text-muted">{label}</div>
        <div className="text-xl font-bold font-mono tabular-nums text-ink mt-0.5">{value}</div>
        {sub && <div className="text-[11px] text-muted font-mono">{sub}</div>}
      </div>
      <div className="w-9 h-9 rounded-full border border-accent/40 bg-subtle flex items-center justify-center shrink-0 cyber-glow">
        {icon}
      </div>
    </div>
  );
}

function InsightRow({ icon, title, detail }: { icon: React.ReactNode; title: string; detail: string }) {
  return (
    <div className="flex items-start gap-2.5">
      <div className="w-7 h-7 rounded-full border border-border bg-subtle flex items-center justify-center shrink-0">
        {icon}
      </div>
      <div>
        <div className="font-medium text-ink">{title}</div>
        <div className="text-muted mt-0.5">{detail}</div>
      </div>
    </div>
  );
}
