import Link from "next/link";
import { ArrowRight, CheckCircle2, LayoutGrid, QrCode, Receipt, ShieldCheck } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col">
      <header className="border-b border-border bg-surface">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-sm bg-accent flex items-center justify-center text-white font-semibold text-xs">
              SZ
            </div>
            <span className="font-semibold tracking-tight text-base">StudyZone</span>
            <span className="text-xs text-muted font-mono ml-1">v2.0</span>
          </div>
          <nav className="flex items-center gap-6 text-sm">
            <Link href="/pricing" className="text-muted hover:text-ink transition-colors">
              Pricing
            </Link>
            <Link href="/help" className="text-muted hover:text-ink transition-colors">
              Help
            </Link>
            <Link href="/contact" className="text-muted hover:text-ink transition-colors">
              Contact
            </Link>
            <Link href="/login" className="text-ink font-medium hover:text-accent transition-colors">
              Sign in
            </Link>
            <Link
              href="/register"
              className="px-3.5 py-1.5 rounded-sm bg-accent text-white text-sm font-medium hover:bg-accent-hover transition-colors"
            >
              Start free trial
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <section className="max-w-6xl mx-auto px-6 py-16 md:py-24">
          <div className="max-w-2xl">
            <p className="text-xs font-mono uppercase tracking-wider text-accent mb-3">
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
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-sm bg-accent text-white text-sm font-medium hover:bg-accent-hover transition-colors"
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

          <div className="mt-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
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
      <div className="w-8 h-8 rounded-sm bg-subtle flex items-center justify-center mb-3">
        {icon}
      </div>
      <h2 className="text-sm font-semibold text-ink">{title}</h2>
      <p className="mt-1.5 text-xs text-muted leading-relaxed">{description}</p>
    </div>
  );
}
