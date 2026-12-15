"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch, ApiError, setAccessToken } from "@/lib/api";
import { validateEmail } from "@/lib/validation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const emailErr = validateEmail(email, true);
    if (emailErr) {
      setError(emailErr);
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch<{ accessToken?: string; user: { role: string } }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      if (res.accessToken) setAccessToken(res.accessToken);
      if (res.user.role === "MEMBER") {
        router.push("/portal");
      } else {
        router.push("/dashboard");
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : "Unable to sign in");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center px-4">
      <div className="w-full max-w-sm bg-surface border border-border rounded-md p-6">
        <div className="flex items-center gap-2 mb-6">
          <div className="w-6 h-6 rounded-sm bg-accent flex items-center justify-center text-white text-xs font-semibold">
            SZ
          </div>
          <span className="font-semibold text-sm">StudyZone Management System</span>
        </div>

        <h1 className="text-lg font-semibold text-ink">Sign in to workspace</h1>
        <p className="text-xs text-muted mt-1">Enter your registered email and password.</p>

        {error && (
          <div className="mt-4 p-2.5 rounded-sm bg-red-50 border border-red-200 text-xs text-error">
            {error}
          </div>
        )}

        <form onSubmit={onSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-ink mb-1" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-9 px-3 rounded-sm border border-border bg-surface text-sm focus:outline-none focus:ring-1 focus:ring-accent"
              placeholder="owner@library.in"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-medium text-ink" htmlFor="password">
                Password
              </label>
              <Link href="/recover-password" className="text-xs text-accent hover:underline">
                Forgot password?
              </Link>
            </div>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full h-9 px-3 rounded-sm border border-border bg-surface text-sm focus:outline-none focus:ring-1 focus:ring-accent"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-9 rounded-sm bg-accent text-white text-sm font-medium hover:bg-accent-hover disabled:opacity-50 transition-colors"
          >
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <p className="mt-5 text-xs text-muted text-center">
          New library?{" "}
          <Link href="/register" className="text-accent font-medium hover:underline">
            Create workspace
          </Link>
        </p>
      </div>
    </div>
  );
}
