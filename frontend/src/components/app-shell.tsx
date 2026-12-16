"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  LayoutDashboard,
  Map,
  PenTool,
  Users,
  CalendarClock,
  CreditCard,
  QrCode,
  Bell,
  BarChart3,
  Settings,
  ShieldCheck,
  Search,
  LogOut,
  Command,
  Sun,
  Moon,
  PanelLeft,
  X,
} from "lucide-react";
import { apiFetch, setAccessToken } from "@/lib/api";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/floor-plan", label: "Live Floor Plan", icon: Map },
  { href: "/dashboard/editor", label: "Floor Editor", icon: PenTool },
  { href: "/dashboard/members", label: "Members", icon: Users },
  { href: "/dashboard/plans", label: "Plans & Shifts", icon: CalendarClock },
  { href: "/dashboard/billing", label: "Billing & Expenses", icon: CreditCard },
  { href: "/dashboard/attendance", label: "Attendance & QR", icon: QrCode },
  { href: "/dashboard/notifications", label: "Reminders", icon: Bell },
  { href: "/dashboard/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/dashboard/users", label: "Users & Activity", icon: ShieldCheck },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

export function AppShell({ children, title }: { children: ReactNode; title: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState("");
  const [dark, setDark] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("sz-theme");
    if (saved === "dark") {
      setDark(true);
      document.documentElement.classList.add("dark");
    }
    apiFetch("/auth/me").catch((err) => {
      if (err && typeof err === "object" && "status" in err && (err as { status: number }).status === 401) {
        setAccessToken(null);
        router.replace("/login");
      }
    });
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
      if (e.key === "Escape") {
        setCmdOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [router]);

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    localStorage.setItem("sz-theme", next ? "dark" : "light");
    document.documentElement.classList.toggle("dark", next);
  }

  async function handleLogout() {
    await apiFetch("/auth/logout", { method: "POST" }).catch(() => {});
    setAccessToken(null);
    router.push("/login");
  }

  const filteredNav = NAV_ITEMS.filter((n) =>
    n.label.toLowerCase().includes(cmdQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-canvas text-ink flex">
      {sidebarOpen && (
        <aside className="w-60 shrink-0 border-r border-border bg-surface hidden md:flex flex-col transition-all">
          <div className="h-14 px-4 border-b border-border flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-6 h-6 rounded-sm liquid-pill flex items-center justify-center text-white text-xs font-semibold shrink-0">
                SZ
              </div>
              <span className="font-semibold text-xs tracking-tight truncate">StudyZone Management System</span>
            </div>
          </div>

          <nav className="flex-1 p-2 space-y-0.5 overflow-y-auto">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-sm text-xs font-medium transition-colors ${
                    active
                      ? "bg-subtle text-accent dark:border dark:border-indigo-500/30"
                      : "text-muted hover:text-ink hover:bg-subtle/60"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="p-2 border-t border-border space-y-1">
            <Link
              href="/reception"
              className="flex items-center justify-center py-1.5 px-3 rounded-sm border border-border text-xs font-medium hover:bg-subtle"
            >
              Reception Kiosk
            </Link>
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-2 px-3 py-1.5 rounded-sm text-xs text-muted hover:text-error hover:bg-subtle"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign out</span>
            </button>
          </div>
        </aside>
      )}

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 md:hidden flex" onClick={() => setMobileMenuOpen(false)}>
          <aside
            className="w-64 bg-surface border-r border-border flex flex-col h-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-14 px-4 border-b border-border flex items-center justify-between">
              <span className="font-semibold text-xs">StudyZone Management System</span>
              <button onClick={() => setMobileMenuOpen(false)} aria-label="Close navigation">
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 p-2 space-y-0.5 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const active = pathname === item.href;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-sm text-xs font-medium ${
                      active ? "bg-subtle text-accent" : "text-muted hover:text-ink"
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 border-b border-border bg-surface px-4 md:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen((v) => !v)}
              aria-label="Toggle sidebar"
              className="hidden md:flex h-8 w-8 rounded-sm border border-border bg-surface items-center justify-center text-muted hover:text-ink"
            >
              <PanelLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="md:hidden h-8 w-8 rounded-sm border border-border bg-surface flex items-center justify-center text-muted hover:text-ink"
            >
              <PanelLeft className="w-4 h-4" />
            </button>
            <h1 className="text-sm font-semibold truncate">{title}</h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setCmdOpen(true)}
              className="h-8 px-3 rounded-sm border border-border bg-canvas text-xs text-muted flex items-center gap-2 hover:text-ink"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Search or jump...</span>
              <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-mono bg-surface border border-border rounded">
                <Command className="w-2.5 h-2.5" />K
              </kbd>
            </button>

            <button
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="h-8 w-8 rounded-sm border border-border bg-surface flex items-center justify-center text-muted hover:text-ink"
            >
              {dark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6 overflow-auto">{children}</main>
      </div>

      {cmdOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/40 flex items-start justify-center pt-24 px-4"
          onClick={() => setCmdOpen(false)}
        >
          <div
            className="w-full max-w-md bg-surface border border-border rounded-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center px-3 border-b border-border">
              <Search className="w-4 h-4 text-muted mr-2" />
              <input
                autoFocus
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                placeholder="Jump to page..."
                className="w-full h-10 bg-transparent text-sm focus:outline-none"
              />
            </div>
            <div className="max-h-64 overflow-y-auto p-1.5">
              {filteredNav.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.href}
                    onClick={() => {
                      setCmdOpen(false);
                      setCmdQuery("");
                      router.push(item.href);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-sm text-xs hover:bg-subtle text-left"
                  >
                    <Icon className="w-4 h-4 text-muted" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
