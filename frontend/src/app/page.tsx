"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, LayoutGrid, QrCode, Receipt, ShieldCheck, Sun, Moon } from "lucide-react";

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
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-sm liquid-pill flex items-center justify-center text-white font-semibold text-xs">
              SZ
            </div>
            <span className="font-semibold tracking-tight text-base">StudyZone</span>
            <span className="text-xs text-muted font-mono ml-1">v2.0</span>
          </div>
          <nav className="flex items-center gap-5 text-sm">
            <Link href="/pricing" className="text-muted hover:text-ink transition-colors hidden sm:inline">
              Pricing
            </Link>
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
              Start free trial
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
        <section className="relative overflow-hidden border-b border-border">
          <ThreeHeroCanvas />
          <div className="relative z-10 max-w-6xl mx-auto px-6 py-20 md:py-28">
            <div className="max-w-2xl bg-surface border border-border rounded-lg p-7 md:p-9">
              <p className="text-xs font-mono uppercase tracking-[0.08em] text-accent mb-3">
                Study Space Operations Platform
              </p>
              <h1 className="text-3xl md:text-4xl font-semibold tracking-tight text-ink leading-tight">
                Visual seat management, shift scheduling, and fee operations for study libraries.
              </h1>
              <p className="mt-4 text-base text-muted leading-relaxed">
                Built specifically for private study libraries, reading rooms, and exam preparation
                centres. Replace paper registers and spreadsheets with a live floor plan, zero-overlap
                shift allocations, QR membership cards, and an auditable financial ledger.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/register"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-sm liquid-pill text-white text-sm font-medium transition-transform hover:scale-[1.02]"
                >
                  Create library workspace
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-sm border border-border bg-surface text-ink text-sm font-medium hover:bg-subtle transition-colors"
                >
                  Sign in to workspace
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section className="max-w-6xl mx-auto px-6 py-14">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <FeatureTile
              icon={<LayoutGrid className="w-4 h-4 text-accent" />}
              title="Visual Floor Plan"
              description="Drag-and-drop room designer and live seat status map with instant assignment, transfer, and atomic swaps."
            />
            <FeatureTile
              icon={<CheckCircle2 className="w-4 h-4 text-accent" />}
              title="Shift-Aware Engine"
              description="Share a single seat across non-overlapping shifts, including cross-midnight schedules, enforced in PostgreSQL."
            />
            <FeatureTile
              icon={<Receipt className="w-4 h-4 text-accent" />}
              title="Accurate Ledger"
              description="Invoices, partial payments, security deposits, refunds, PDF receipts, and automated fee reminders."
            />
            <FeatureTile
              icon={<QrCode className="w-4 h-4 text-accent" />}
              title="QR Cards & Attendance"
              description="CR80 & A4 membership cards with revocable QR tokens for fast reception check-in and study duration logs."
            />
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-surface py-6">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-3.5 h-3.5 text-accent" />
            <span>StudyZone V2.0.0 — Standalone Study Space Management System</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/pricing" className="hover:text-ink">Pricing</Link>
            <Link href="/contact" className="hover:text-ink">Contact</Link>
            <Link href="/help" className="hover:text-ink">Documentation</Link>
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
