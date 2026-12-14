"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { apiFetch, ApiError } from "@/lib/api";

interface Branch {
  id: string;
  name: string;
  code: string;
  status: string;
}

interface Staff {
  id: string;
  fullName: string;
  email: string;
  role: string;
  status: string;
}

export default function SettingsPage() {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [branchForm, setBranchForm] = useState({ name: "", code: "" });
  const [inviteForm, setInviteForm] = useState({ fullName: "", email: "", role: "RECEPTIONIST", temporaryPassword: "" });
  const [msg, setMsg] = useState<string | null>(null);

  async function load() {
    const [b, s] = await Promise.all([
      apiFetch<Branch[]>("/branches"),
      apiFetch<Staff[]>("/users").catch(() => []),
    ]);
    setBranches(b);
    setStaff(s);
  }

  useEffect(() => {
    load().catch(() => {});
  }, []);

  async function addBranch(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    try {
      await apiFetch("/branches", { method: "POST", body: JSON.stringify(branchForm) });
      setBranchForm({ name: "", code: "" });
      setMsg("Branch created.");
      await load();
    } catch (err) {
      setMsg(err instanceof ApiError ? err.detail : "Failed");
    }
  }

  async function inviteStaff(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    try {
      await apiFetch("/users/invite", {
        method: "POST",
        body: JSON.stringify({ ...inviteForm, branchId: branches[0]?.id }),
      });
      setInviteForm({ fullName: "", email: "", role: "RECEPTIONIST", temporaryPassword: "" });
      setMsg("Staff member invited.");
      await load();
    } catch (err) {
      setMsg(err instanceof ApiError ? err.detail : "Invite failed");
    }
  }

  return (
    <AppShell title="Branches, Staff & Settings">
      <div className="space-y-6">
        {msg && <div className="px-3 py-2 rounded-sm bg-surface border border-border text-xs">{msg}</div>}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-surface border border-border rounded-md p-4 space-y-4">
            <h2 className="text-sm font-semibold">Branches</h2>
            <form onSubmit={addBranch} className="flex gap-2">
              <input required placeholder="Branch Name" value={branchForm.name} onChange={(e) => setBranchForm({ ...branchForm, name: e.target.value })} className="flex-1 h-8 px-2.5 border border-border rounded-sm text-xs" />
              <input required placeholder="Code (e.g. BR2)" value={branchForm.code} onChange={(e) => setBranchForm({ ...branchForm, code: e.target.value })} className="w-28 h-8 px-2.5 border border-border rounded-sm text-xs font-mono" />
              <button type="submit" className="h-8 px-3 rounded-sm bg-accent text-white text-xs font-medium">Add</button>
            </form>
            <div className="divide-y divide-border text-xs">
              {branches.map((b) => (
                <div key={b.id} className="py-2 flex justify-between">
                  <span className="font-medium">{b.name}</span>
                  <span className="font-mono text-muted">{b.code} · {b.status}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-surface border border-border rounded-md p-4 space-y-4">
            <h2 className="text-sm font-semibold">Staff & Roles</h2>
            <form onSubmit={inviteStaff} className="grid grid-cols-2 gap-2">
              <input required placeholder="Full Name" value={inviteForm.fullName} onChange={(e) => setInviteForm({ ...inviteForm, fullName: e.target.value })} className="h-8 px-2.5 border border-border rounded-sm text-xs" />
              <input required type="email" placeholder="Email" value={inviteForm.email} onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })} className="h-8 px-2.5 border border-border rounded-sm text-xs" />
              <select value={inviteForm.role} onChange={(e) => setInviteForm({ ...inviteForm, role: e.target.value })} className="h-8 px-2 border border-border rounded-sm text-xs bg-surface">
                <option value="BRANCH_MANAGER">Branch Manager</option>
                <option value="RECEPTIONIST">Receptionist</option>
                <option value="ACCOUNTANT">Accountant</option>
                <option value="STAFF">Staff</option>
              </select>
              <input required minLength={8} type="password" placeholder="Temp Password" value={inviteForm.temporaryPassword} onChange={(e) => setInviteForm({ ...inviteForm, temporaryPassword: e.target.value })} className="h-8 px-2.5 border border-border rounded-sm text-xs" />
              <button type="submit" className="col-span-2 h-8 rounded-sm bg-accent text-white text-xs font-medium">Invite Staff</button>
            </form>
            <div className="divide-y divide-border text-xs">
              {staff.map((s) => (
                <div key={s.id} className="py-2 flex justify-between">
                  <span>{s.fullName} ({s.email})</span>
                  <span className="font-mono text-muted">{s.role}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
