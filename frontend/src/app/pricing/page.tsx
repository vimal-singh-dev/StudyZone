import Link from "next/link";

const plans = [
  {
    name: "Starter",
    price: "₹999",
    period: "/ month",
    seats: "Up to 75 seats · 1 branch",
    features: ["Interactive floor plan", "Shift allocations", "QR membership cards", "Billing & receipts"],
  },
  {
    name: "Growth",
    price: "₹1,999",
    period: "/ month",
    seats: "Up to 250 seats · 1 branch",
    features: ["Everything in Starter", "Automated fee reminders", "Expense tracking", "Reservations & waitlist"],
  },
  {
    name: "Multi-Branch Pro",
    price: "₹3,499",
    period: "/ month",
    seats: "Unlimited seats · Multi-branch",
    features: ["Consolidated analytics", "Branch-scoped RBAC", "Audit logs", "Priority support"],
  },
];

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-canvas text-ink px-6 py-12 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-10">
        <Link href="/" className="text-sm font-semibold text-accent">← Back to StudyZone</Link>
        <Link href="/register" className="px-3.5 py-1.5 rounded-sm bg-accent text-white text-sm font-medium">
          Create workspace
        </Link>
      </div>
      <h1 className="text-2xl font-semibold">Transparent pricing per branch</h1>
      <p className="text-sm text-muted mt-1">All plans include PostgreSQL-enforced shift scheduling and financial ledger.</p>
      <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
        {plans.map((p) => (
          <div key={p.name} className="bg-surface border border-border rounded-md p-5 flex flex-col">
            <h2 className="text-sm font-semibold">{p.name}</h2>
            <p className="text-xs text-muted mt-0.5">{p.seats}</p>
            <div className="mt-4 flex items-baseline gap-1">
              <span className="text-2xl font-semibold font-mono">{p.price}</span>
              <span className="text-xs text-muted">{p.period}</span>
            </div>
            <ul className="mt-4 space-y-2 text-xs text-muted flex-1">
              {p.features.map((f) => (
                <li key={f}>• {f}</li>
              ))}
            </ul>
            <Link
              href="/register"
              className="mt-6 text-center py-2 rounded-sm border border-border text-xs font-medium hover:bg-subtle"
            >
              Get started
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
