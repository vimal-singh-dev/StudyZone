"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";

interface UserProfile {
  fullName: string;
  email: string;
  tenantName: string;
  role: string;
}

export default function MemberPortalPage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);

  useEffect(() => {
    apiFetch<UserProfile>("/auth/me").then(setProfile).catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-canvas text-ink p-6 max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between border-b border-border pb-4">
        <div>
          <h1 className="text-lg font-semibold">Member Portal</h1>
          <p className="text-xs text-muted">
            {profile ? `${profile.fullName} · ${profile.tenantName}` : "Sign in to view your membership"}
          </p>
        </div>
        <Link href="/login" className="text-xs text-accent hover:underline">
          Switch Account
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
        <div className="bg-surface border border-border rounded-md p-4">
          <h2 className="font-semibold mb-1">Assigned Seat & Shift</h2>
          <p className="text-muted">View your seat location, active shift timings, and request seat changes via reception.</p>
        </div>
        <div className="bg-surface border border-border rounded-md p-4">
          <h2 className="font-semibold mb-1">Membership Card & Receipts</h2>
          <p className="text-muted">Download your CR80 QR membership card and PDF payment receipts.</p>
        </div>
      </div>
    </div>
  );
}
