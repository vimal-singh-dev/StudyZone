import Link from "next/link";

export default function HelpPage() {
  return (
    <div className="min-h-screen bg-canvas text-ink px-6 py-12 max-w-3xl mx-auto">
      <Link href="/" className="text-sm font-semibold text-accent">← Back to StudyZone Management System</Link>
      <h1 className="text-2xl font-semibold mt-6">StudyZone Management System — Quick Guide</h1>
      <div className="mt-6 space-y-4">
        {[
          { q: "How do I design my reading room?", a: "Go to Floor Plan Editor, add rooms and desks, snap to grid, and click Publish." },
          { q: "Can two students share one seat in different shifts?", a: "Yes. Define non-overlapping shifts (e.g. Morning 06:00–14:00 and Evening 14:00–22:00) and assign each member to their shift." },
          { q: "How are QR membership cards verified?", a: "Each card encodes an opaque revocable token verified against the backend attendance endpoint." },
        ].map((item) => (
          <div key={item.q} className="bg-surface border border-border rounded-md p-4">
            <h2 className="text-sm font-semibold">{item.q}</h2>
            <p className="text-xs text-muted mt-1">{item.a}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
