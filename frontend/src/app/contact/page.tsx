import Link from "next/link";

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-canvas text-ink px-6 py-12 max-w-2xl mx-auto">
      <Link href="/" className="text-sm font-semibold text-accent">← Back to StudyZone Management System</Link>
      <h1 className="text-2xl font-semibold mt-6">Contact StudyZone Management System Support</h1>
      <p className="text-sm text-muted mt-2">
        For onboarding, multi-branch migration, or self-hosted deployment inquiries, reach out to our engineering team.
      </p>
      <div className="mt-6 bg-surface border border-border rounded-md p-5 space-y-3 text-sm">
        <div>
          <span className="text-xs text-muted block">Support Email</span>
          <span className="font-mono">support@studyzone.local</span>
        </div>
        <div>
          <span className="text-xs text-muted block">Operating Hours</span>
          <span>Monday – Saturday, 09:00 – 19:00 IST</span>
        </div>
      </div>
    </div>
  );
}
