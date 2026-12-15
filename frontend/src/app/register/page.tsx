"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch, ApiError, setAccessToken } from "@/lib/api";
import { validateEmail, validatePhone } from "@/lib/validation";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    businessName: "",
    branchName: "Main Branch",
    fullName: "",
    email: "",
    phone: "",
    password: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const emailErr = validateEmail(form.email, true);
    if (emailErr) {
      setError(emailErr);
      return;
    }
    const phoneErr = validatePhone(form.phone, false);
    if (phoneErr) {
      setError(phoneErr);
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch<{ accessToken?: string }>("/auth/register", {
        method: "POST",
        body: JSON.stringify(form),
      });
      if (res.accessToken) setAccessToken(res.accessToken);
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : "Registration failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md bg-surface border border-border rounded-md p-6">
        <div className="flex items-center gap-2 mb-5">
          <div className="w-6 h-6 rounded-sm bg-accent flex items-center justify-center text-white text-xs font-semibold">
            SZ
          </div>
          <span className="font-semibold text-sm">StudyZone Management System</span>
        </div>

        <h1 className="text-lg font-semibold text-ink">Create library workspace</h1>
        <p className="text-xs text-muted mt-1">
          Set up your study library, main branch, and owner account.
        </p>

        {error && (
          <div className="mt-4 p-2.5 rounded-sm bg-red-50 border border-red-200 text-xs text-error">
            {error}
          </div>
        )}

        <form onSubmit={onSubmit} className="mt-5 space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-ink mb-1">Library / Business Name</label>
            <input
              type="text"
              required
              value={form.businessName}
              onChange={(e) => setForm({ ...form, businessName: e.target.value })}
              className="w-full h-9 px-3 rounded-sm border border-border bg-surface text-sm focus:outline-none focus:ring-1 focus:ring-accent"
              placeholder="Takshila Study Hall"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-ink mb-1">First Branch Name</label>
              <input
                type="text"
                required
                value={form.branchName}
                onChange={(e) => setForm({ ...form, branchName: e.target.value })}
                className="w-full h-9 px-3 rounded-sm border border-border bg-surface text-sm focus:outline-none focus:ring-1 focus:ring-accent"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink mb-1">Phone</label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full h-9 px-3 rounded-sm border border-border bg-surface text-sm focus:outline-none focus:ring-1 focus:ring-accent"
                placeholder="9876543210"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-ink mb-1">Owner Full Name</label>
            <input
              type="text"
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className="w-full h-9 px-3 rounded-sm border border-border bg-surface text-sm focus:outline-none focus:ring-1 focus:ring-accent"
              placeholder="Aarav Sharma"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-ink mb-1">Email</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full h-9 px-3 rounded-sm border border-border bg-surface text-sm focus:outline-none focus:ring-1 focus:ring-accent"
              placeholder="owner@library.in"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-ink mb-1">Password (min 8 chars)</label>
            <input
              type="password"
              required
              minLength={8}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full h-9 px-3 rounded-sm border border-border bg-surface text-sm focus:outline-none focus:ring-1 focus:ring-accent"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-9 rounded-sm bg-accent text-white text-sm font-medium hover:bg-accent-hover disabled:opacity-50 transition-colors"
          >
            {loading ? "Creating workspace..." : "Create workspace"}
          </button>
        </form>

        <p className="mt-5 text-xs text-muted text-center">
          Already have a workspace?{" "}
          <Link href="/login" className="text-accent font-medium hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
