import Link from "next/link";

export default function RecoverPasswordPage() {
  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center px-4">
      <div className="w-full max-w-sm bg-surface border border-border rounded-md p-6">
        <h1 className="text-lg font-semibold text-ink">Password recovery</h1>
        <p className="text-xs text-muted mt-1">
          Contact your branch manager or workspace owner to reset staff credentials, or use the CLI recovery tool in self-hosted mode.
        </p>
        <Link
          href="/login"
          className="mt-5 block text-center w-full py-2 rounded-sm bg-accent text-white text-sm font-medium hover:bg-accent-hover"
        >
          Back to sign in
        </Link>
      </div>
    </div>
  );
}
