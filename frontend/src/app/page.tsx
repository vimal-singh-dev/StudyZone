"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  LayoutGrid,
  QrCode,
  Receipt,
  ShieldCheck,
  Sun,
  Moon,
  Layers,
  Clock,
  Users,
  BarChart3,
} from "lucide-react";

const ThreeHeroCanvas = dynamic(() => import("@/components/three-hero-canvas"), { ssr: false });

export default function LandingPage() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("sz-theme");
    if (saved === "dark") {
      setDark(true);
      document.documentElement.classList.add("dark");
    }
  }, []);

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    localStorage.setItem("sz-theme", next ? "dark" : "light");
    document.documentElement.classList.toggle("dark", next);
  }

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col">
      <header className="border-b border-border bg-surface sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-sm liquid-pill flex items-center justify-center text-white font-semibold text-xs shrink-0">
              SZ
            </div>
            <span className="font-semibold tracking-tight text-sm sm:text-base truncate">
              StudyZone Management System
            </span>
          </div>
          <nav className="flex items-center gap-4 sm:gap-5 text-sm shrink-0">
            <Link href="/help" className="text-muted hover:text-ink transition-colors hidden sm:inline">
              Help
            </Link>
            <Link href="/contact" className="text-muted hover:text-ink transition-colors hidden sm:inline">
              Contact
            </Link>
            <Link href="/login" className="text-ink font-medium hover:text-accent transition-colors">
              Sign in
            </Link>
            <Link
              href="/register"
              className="px-3.5 py-1.5 rounded-sm liquid-pill text-white text-sm font-medium transition-transform hover:scale-[1.02]"
            >
              Get started
            </Link>
            <button
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="h-8 w-8 rounded-sm border border-border bg-surface flex items-center justify-center text-muted hover:text-ink"
            >
              {dark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* Three.js Interactive Liquid-Glass Hero Section */}
        <section className="relative overflow-hidden border-b border-border min-h-[580px] flex items-center">
          <ThreeHeroCanvas />
          <div className="relative z-10 max-w-6xl mx-auto px-6 py-16 md:py-24 w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 bg-surface border border-border rounded-lg p-7 md:p-10">
              <p className="text-xs font-mono uppercase tracking-[0.08em] text-accent mb-3">
                Standalone Study Space Operations Platform
              </p>
              <h1 className="text-3xl md:text-5xl font-semibold tracking-tight text-ink leading-[1.12]">
                Visual seat management, shift scheduling, and fee operations for study libraries.
              </h1>
              <p className="mt-4 text-sm md:text-base text-muted leading-relaxed">
                Built specifically for private study libraries, reading rooms, competitive exam
                preparation centres, and shared study spaces. Replace paper registers and disconnected
                spreadsheets with an interactive drag-and-drop floor plan, zero-overlap shift
                allocations, CR80 QR membership cards, and an auditable financial ledger.
              </p>

              <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-2.5 rounded-sm bg-subtle/70 border border-border">
                  <div className="font-semibold text-ink">18+ Floor Elements</div>
                  <div className="text-muted mt-0.5">Desks, cabins, pods, AC & walls</div>
                </div>
                <div className="p-2.5 rounded-sm bg-subtle/70 border border-border">
                  <div className="font-semibold text-ink">Zero Shift Overlaps</div>
                  <div className="text-muted mt-0.5">PostgreSQL exclusion constraints</div>
                </div>
                <div className="p-2.5 rounded-sm bg-subtle/70 border border-border col-span-2 sm:col-span-1">
                  <div className="font-semibold text-ink">PDF Receipts & Cards</div>
                  <div className="text-muted mt-0.5">ZXing QR + CR80 PDF export</div>
                </div>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/register"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-sm liquid-pill text-white text-sm font-medium transition-transform hover:scale-[1.02]"
                >
                  Create library workspace
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-sm border border-border bg-surface text-ink text-sm font-medium hover:bg-subtle transition-colors"
                >
                  Sign in to workspace
                </Link>
              </div>
            </div>

            {/* Right Liquid Glass Capability Stack */}
            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
              <div className="bg-surface border border-border rounded-md p-4 flex items-start gap-3">
                <div className="w-8 h-8 rounded-sm bg-subtle flex items-center justify-center shrink-0 cyber-glow">
                  <Layers className="w-4 h-4 text-accent" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-ink">Live Actual Seat Arrangement</h2>
                  <p className="text-xs text-muted mt-0.5">
                    View the exact room layout published by managers and click any seat to register, assign, transfer, or change plans.
                  </p>
                </div>
              </div>
              <div className="bg-surface border border-border rounded-md p-4 flex items-start gap-3">
                <div className="w-8 h-8 rounded-sm bg-subtle flex items-center justify-center shrink-0 cyber-glow">
                  <Clock className="w-4 h-4 text-accent" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-ink">Multi-Shift & Cross-Midnight</h2>
                  <p className="text-xs text-muted mt-0.5">
                    Share a single desk across Morning, Afternoon, Evening, or Night shifts with atomic two-member seat swaps.
                  </p>
                </div>
              </div>
              <div className="bg-surface border border-border rounded-md p-4 flex items-start gap-3">
                <div className="w-8 h-8 rounded-sm bg-subtle flex items-center justify-center shrink-0 cyber-glow">
                  <BarChart3 className="w-4 h-4 text-accent" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-ink">Real Ledger & Operating Profit</h2>
                  <p className="text-xs text-muted mt-0.5">
                    Track invoices, partial payments, expenses, and seat-level occupancy derived directly from PostgreSQL.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Core Platform Capabilities */}
        <section className="max-w-6xl mx-auto px-6 py-14 space-y-12">
          <div>
            <h2 className="text-xs font-mono uppercase tracking-[0.08em] text-accent mb-2">
              Core Capabilities
            </h2>
            <p className="text-xl font-semibold text-ink">
              Everything required to run a modern study centre
            </p>
            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <FeatureTile
                icon={<LayoutGrid className="w-4 h-4 text-accent" />}
                title="Visual Floor Plan"
                description="Drag-and-drop room designer with alignment, resize handles, bulk seat numbering, and live seat status map."
              />
              <FeatureTile
                icon={<CheckCircle2 className="w-4 h-4 text-accent" />}
                title="Shift-Aware Engine"
                description="Share a single seat across non-overlapping shifts, including cross-midnight schedules, enforced in PostgreSQL."
              />
              <FeatureTile
                icon={<Receipt className="w-4 h-4 text-accent" />}
                title="Accurate Ledger"
                description="Idempotent invoices, partial payments, security deposits, refunds, PDF receipts, and automated fee reminders."
              />
              <FeatureTile
                icon={<QrCode className="w-4 h-4 text-accent" />}
                title="QR Cards & Attendance"
                description="CR80 membership cards with revocable QR tokens for fast reception check-in and study duration logs."
              />
            </div>
          </div>

          {/* Role-Based Workflows */}
          <div className="border-t border-border pt-12">
            <h2 className="text-xs font-mono uppercase tracking-[0.08em] text-accent mb-2">
              Role-Based Workflows
            </h2>
            <p className="text-xl font-semibold text-ink mb-6">
              Dedicated interfaces for every team member
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-surface border border-border rounded-md p-5">
                <div className="flex items-center gap-2 text-sm font-semibold text-ink mb-2">
                  <Users className="w-4 h-4 text-accent" /> Owners & Branch Managers
                </div>
                <p className="text-xs text-muted leading-relaxed">
                  Design multi-floor layouts, publish seat inventories, manage staff RBAC, monitor branch occupancy, and track operating profit.
                </p>
              </div>
              <div className="bg-surface border border-border rounded-md p-5">
                <div className="flex items-center gap-2 text-sm font-semibold text-ink mb-2">
                  <QrCode className="w-4 h-4 text-accent" /> Receptionists
                </div>
                <p className="text-xs text-muted leading-relaxed">
                  Use the Reception Kiosk for 2-second member lookup, QR check-in/out scanning, instant seat assignment, and cash/UPI fee collection.
                </p>
              </div>
              <div className="bg-surface border border-border rounded-md p-5">
                <div className="flex items-center gap-2 text-sm font-semibold text-ink mb-2">
                  <ShieldCheck className="w-4 h-4 text-accent" /> Members & Students
                </div>
                <p className="text-xs text-muted leading-relaxed">
                  Access the Member Portal to view assigned seats, download CR80 QR membership cards, check fee deadlines, and download PDF receipts.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-surface py-6">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-3.5 h-3.5 text-accent" />
            <span>StudyZone Management System — Standalone Study Space Platform</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/contact" className="hover:text-ink">Contact</Link>
            <Link href="/help" className="hover:text-ink">Documentation</Link>
            <Link href="/login" className="hover:text-ink">Sign in</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

function FeatureTile({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="p-5 bg-surface border border-border rounded-md">
      <div className="w-8 h-8 rounded-sm bg-subtle flex items-center justify-center mb-3 cyber-glow">
        {icon}
      </div>
      <h2 className="text-sm font-semibold text-ink">{title}</h2>
      <p className="mt-1.5 text-xs text-muted leading-relaxed">{description}</p>
    </div>
  );
}
