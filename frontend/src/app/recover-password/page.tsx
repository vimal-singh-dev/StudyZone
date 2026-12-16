"use client";

import Link from "next/link";
import { useState } from "react";
import { apiFetch, ApiError } from "@/lib/api";
import { validateEmail } from "@/lib/validation";

export default function RecoverPasswordPage() {
  const [step, setStep] = useState<"request" | "verify" | "done">("request");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleRequestCode(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    const emailErr = validateEmail(email, true);
    if (emailErr) {
      setError(emailErr);
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch<{ message: string }>("/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });
      setMessage(res.message);
      setStep("verify");
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : "Could not send verification code");
    } finally {
      setLoading(false);
    }
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    if (!/^\d{6}$/.test(code.trim())) {
      setError("Enter the 6-digit verification code sent to your email.");
      return;
    }
    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch<{ message: string }>("/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          code: code.trim(),
          newPassword,
        }),
      });
      setMessage(res.message);
      setStep("done");
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : "Invalid or expired verification code");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center px-4">
      <div className="w-full max-w-sm bg-surface border border-border rounded-md p-6 space-y-4">
        <div>
          <h1 className="text-lg font-semibold text-ink">Password recovery</h1>
          <p className="text-xs text-muted mt-1">
            {step === "request" && "Enter your registered email address to receive a 6-digit verification code."}
            {step === "verify" && `Enter the 6-digit code sent to ${email} and choose a new password.`}
            {step === "done" && "Your password has been updated."}
          </p>
        </div>

        {error && (
          <div className="px-3 py-2 rounded-sm bg-red-500/10 border border-red-500/30 text-xs text-error">
            {error}
          </div>
        )}
        {message && (
          <div className="px-3 py-2 rounded-sm bg-subtle border border-border text-xs text-ink">
            {message}
          </div>
        )}

        {step === "request" && (
          <form onSubmit={handleRequestCode} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-ink mb-1">Email address</label>
              <input
                required
                type="email"
                placeholder="you@library.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-9 px-3 border border-border rounded-sm bg-surface text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2 rounded-sm bg-accent text-white text-sm font-medium hover:bg-accent-hover disabled:opacity-50"
            >
              {loading ? "Sending..." : "Send verification code"}
            </button>
          </form>
        )}

        {step === "verify" && (
          <form onSubmit={handleResetPassword} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-ink mb-1">6-digit verification code</label>
              <input
                required
                inputMode="numeric"
                maxLength={6}
                placeholder="123456"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full h-9 px-3 border border-border rounded-sm bg-surface text-sm font-mono tracking-widest"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink mb-1">New password</label>
              <input
                required
                minLength={8}
                type="password"
                placeholder="Minimum 8 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full h-9 px-3 border border-border rounded-sm bg-surface text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink mb-1">Confirm new password</label>
              <input
                required
                minLength={8}
                type="password"
                placeholder="Re-enter new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full h-9 px-3 border border-border rounded-sm bg-surface text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2 rounded-sm bg-accent text-white text-sm font-medium hover:bg-accent-hover disabled:opacity-50"
            >
              {loading ? "Resetting..." : "Verify code & reset password"}
            </button>
            <button
              type="button"
              onClick={() => {
                setStep("request");
                setError(null);
              }}
              className="w-full text-center text-xs text-muted hover:text-ink"
            >
              Resend code or use another email
            </button>
          </form>
        )}

        <Link
          href="/login"
          className="block text-center w-full py-2 rounded-sm border border-border text-sm font-medium text-ink hover:bg-subtle"
        >
          {step === "done" ? "Sign in with new password" : "Back to sign in"}
        </Link>
      </div>
    </div>
  );
}
