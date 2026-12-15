"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { apiFetch, ApiError } from "@/lib/api";
import { validateEmail, validatePhone } from "@/lib/validation";
import { Plus, Search } from "lucide-react";

interface Member {
  id: string;
  memberCode: string;
  fullName: string;
  mobile: string;
  email: string | null;
  examCategory: string | null;
  joiningDate: string;
  status: string;
}

export default function MembersPage() {
  const [branchId, setBranchId] = useState("");
  const [members, setMembers] = useState<Member[]>([]);
  const [query, setQuery] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ fullName: "", mobile: "", email: "", examCategory: "", institution: "" });
  const [error, setError] = useState<string | null>(null);

  async function load(q = "") {
    const branches = await apiFetch<{ id: string }[]>("/branches");
    const bId = branchId || branches[0]?.id;
    if (!bId) return;
    setBranchId(bId);
    const list = await apiFetch<Member[]>(`/members?branchId=${bId}&q=${encodeURIComponent(q)}`);
    setMembers(list);
  }

  useEffect(() => {
    load().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const phoneErr = validatePhone(form.mobile, true);
    if (phoneErr) {
      setError(phoneErr);
      return;
    }
    const emailErr = validateEmail(form.email, false);
    if (emailErr) {
      setError(emailErr);
      return;
    }
    try {
      await apiFetch("/members", {
        method: "POST",
        body: JSON.stringify({ branchId, ...form }),
      });
      setForm({ fullName: "", mobile: "", email: "", examCategory: "", institution: "" });
      setShowAdd(false);
      await load(query);
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : "Failed to register member");
    }
  }

  return (
    <AppShell title="Member Directory">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-2.5" />
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                load(e.target.value).catch(() => {});
              }}
              placeholder="Search name, mobile, ID..."
              className="w-full h-8 pl-8 pr-3 rounded-sm border border-border bg-surface text-xs"
            />
          </div>
          <button
            onClick={() => setShowAdd(!showAdd)}
            className="h-8 px-3 rounded-sm bg-accent text-white text-xs font-medium hover:bg-accent-hover inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> Register Member
          </button>
        </div>

        {showAdd && (
          <form onSubmit={handleCreate} className="bg-surface border border-border rounded-md p-4 space-y-3">
            <h2 className="text-sm font-semibold">New Member Registration</h2>
            {error && <p className="text-xs text-error">{error}</p>}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input required placeholder="Full Name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="h-8 px-2.5 border border-border rounded-sm text-xs" />
              <input required placeholder="Mobile" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className="h-8 px-2.5 border border-border rounded-sm text-xs" />
              <input type="email" placeholder="Email (optional)" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="h-8 px-2.5 border border-border rounded-sm text-xs" />
              <input placeholder="Exam Category (e.g. UPSC, GATE)" value={form.examCategory} onChange={(e) => setForm({ ...form, examCategory: e.target.value })} className="h-8 px-2.5 border border-border rounded-sm text-xs" />
              <input placeholder="Institution" value={form.institution} onChange={(e) => setForm({ ...form, institution: e.target.value })} className="h-8 px-2.5 border border-border rounded-sm text-xs" />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowAdd(false)} className="h-8 px-3 rounded-sm border border-border text-xs">Cancel</button>
              <button type="submit" className="h-8 px-3 rounded-sm bg-accent text-white text-xs font-medium">Save Member</button>
            </div>
          </form>
        )}

        <div className="bg-surface border border-border rounded-md overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-subtle border-b border-border text-left text-muted">
              <tr>
                <th className="p-3">Member ID</th>
                <th className="p-3">Name</th>
                <th className="p-3">Mobile</th>
                <th className="p-3">Exam / Goal</th>
                <th className="p-3">Joined</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {members.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-muted">No members registered yet.</td>
                </tr>
              ) : (
                members.map((m) => (
                  <tr key={m.id} className="border-b border-border hover:bg-subtle/40">
                    <td className="p-3 font-mono">{m.memberCode}</td>
                    <td className="p-3 font-medium">{m.fullName}</td>
                    <td className="p-3 font-mono">{m.mobile}</td>
                    <td className="p-3 text-muted">{m.examCategory || "—"}</td>
                    <td className="p-3 font-mono">{m.joiningDate}</td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded-sm bg-subtle text-[11px] font-medium">{m.status}</span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
