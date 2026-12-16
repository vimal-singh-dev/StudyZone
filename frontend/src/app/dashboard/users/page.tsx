"use client";

import { useCallback, useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { apiFetch, ApiError } from "@/lib/api";
import { RefreshCw, UserPlus, Edit3, KeyRound, Unlock, LogOut, Activity, Wifi } from "lucide-react";

interface Branch {
  id: string;
  name: string;
  code: string;
}

interface StaffUser {
  id: string;
  branchId: string | null;
  fullName: string;
  email: string;
  phone: string | null;
  role: string;
  status: string;
  failedLoginAttempts: number;
  lockedUntil: string | null;
  lastLoginAt: string | null;
  activeSessions: number;
}

interface ActiveSession {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  role: string;
  ipAddress: string | null;
  userAgent: string | null;
  connectedAt: string;
  expiresAt: string;
}

interface AuditEntry {
  id: string;
  actorUserId: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  details: string | null;
  createdAt: string;
}

const ROLES = ["BUSINESS_OWNER", "BRANCH_MANAGER", "RECEPTIONIST", "ACCOUNTANT", "STAFF"];

export default function UsersAndActivityPage() {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [users, setUsers] = useState<StaffUser[]>([]);
  const [sessions, setSessions] = useState<ActiveSession[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>([]);
  const [search, setSearch] = useState("");
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastSynced, setLastSynced] = useState<string>("");
  const [msg, setMsg] = useState<string | null>(null);

  const [addForm, setAddForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    branchId: "",
    role: "RECEPTIONIST",
    temporaryPassword: "",
  });

  const [editing, setEditing] = useState<StaffUser | null>(null);
  const [editForm, setEditForm] = useState({
    fullName: "",
    phone: "",
    branchId: "",
    role: "RECEPTIONIST",
    status: "ACTIVE",
  });

  const [resetTarget, setResetTarget] = useState<StaffUser | null>(null);
  const [newPassword, setNewPassword] = useState("");

  const loadAll = useCallback(async () => {
    const [b, u, s, a] = await Promise.all([
      apiFetch<Branch[]>("/branches").catch(() => []),
      apiFetch<StaffUser[]>("/users").catch(() => []),
      apiFetch<ActiveSession[]>("/users/sessions").catch(() => []),
      apiFetch<AuditEntry[]>("/audit-logs").catch(() => []),
    ]);
    setBranches(b);
    setUsers(u);
    setSessions(s);
    setAuditLogs(a.slice(0, 20));
    setAddForm((prev) => ({ ...prev, branchId: prev.branchId || b[0]?.id || "" }));
    setLastSynced(new Date().toLocaleTimeString());
  }, []);

  useEffect(() => {
    loadAll().catch(() => {});
  }, [loadAll]);

  useEffect(() => {
    if (!autoRefresh) return;
    const timer = setInterval(() => {
      loadAll().catch(() => {});
    }, 5000);
    return () => clearInterval(timer);
  }, [autoRefresh, loadAll]);

  async function handleAddUser(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    try {
      await apiFetch("/users/invite", {
        method: "POST",
        body: JSON.stringify({
          fullName: addForm.fullName,
          email: addForm.email,
          phone: addForm.phone || null,
          branchId: addForm.branchId || branches[0]?.id || null,
          role: addForm.role,
          temporaryPassword: addForm.temporaryPassword,
        }),
      });
      setAddForm({
        fullName: "",
        email: "",
        phone: "",
        branchId: branches[0]?.id || "",
        role: "RECEPTIONIST",
        temporaryPassword: "",
      });
      setMsg("User added successfully.");
      await loadAll();
    } catch (err) {
      setMsg(err instanceof ApiError ? err.detail : "Failed to add user");
    }
  }

  function startEdit(u: StaffUser) {
    setEditing(u);
    setEditForm({
      fullName: u.fullName,
      phone: u.phone || "",
      branchId: u.branchId || branches[0]?.id || "",
      role: u.role,
      status: u.status,
    });
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setMsg(null);
    try {
      await apiFetch(`/users/${editing.id}`, {
        method: "PUT",
        body: JSON.stringify({
          fullName: editForm.fullName,
          phone: editForm.phone,
          branchId: editForm.branchId || null,
          role: editForm.role,
          status: editForm.status,
        }),
      });
      setEditing(null);
      setMsg("User updated.");
      await loadAll();
    } catch (err) {
      setMsg(err instanceof ApiError ? err.detail : "Update failed");
    }
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    if (!resetTarget) return;
    setMsg(null);
    try {
      await apiFetch(`/users/${resetTarget.id}/reset-password`, {
        method: "POST",
        body: JSON.stringify({ newPassword }),
      });
      setResetTarget(null);
      setNewPassword("");
      setMsg(`Password reset & active sessions revoked for ${resetTarget.email}.`);
      await loadAll();
    } catch (err) {
      setMsg(err instanceof ApiError ? err.detail : "Password reset failed");
    }
  }

  async function handleUnlock(u: StaffUser) {
    setMsg(null);
    try {
      await apiFetch(`/users/${u.id}/unlock`, { method: "POST" });
      setMsg(`Unlocked ${u.email}.`);
      await loadAll();
    } catch (err) {
      setMsg(err instanceof ApiError ? err.detail : "Unlock failed");
    }
  }

  async function handleRevokeSession(sessionId: string) {
    setMsg(null);
    try {
      await apiFetch(`/users/sessions/${sessionId}/revoke`, { method: "POST" });
      setMsg("Session disconnected.");
      await loadAll();
    } catch (err) {
      setMsg(err instanceof ApiError ? err.detail : "Failed to disconnect session");
    }
  }

  const filteredUsers = users.filter((u) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      u.fullName.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.role.toLowerCase().includes(q)
    );
  });

  const lockedOrInactiveCount = users.filter(
    (u) => u.status !== "ACTIVE" || (u.lockedUntil && new Date(u.lockedUntil) > new Date())
  ).length;

  return (
    <AppShell title="Users & Live Activity">
      <div className="space-y-6">
        {/* Live Sync Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-muted">
            <span className={`inline-block w-2 h-2 rounded-full ${autoRefresh ? "bg-emerald-500 animate-pulse" : "bg-zinc-400"}`} />
            <span>{autoRefresh ? "Live polling every 5s" : "Auto-refresh paused"}</span>
            {lastSynced && <span className="font-mono">· Synced {lastSynced}</span>}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAutoRefresh((v) => !v)}
              className="h-8 px-3 rounded-sm border border-border bg-surface text-xs hover:bg-subtle"
            >
              {autoRefresh ? "Pause Live" : "Resume Live"}
            </button>
            <button
              type="button"
              onClick={() => loadAll().catch(() => {})}
              className="h-8 px-3 rounded-sm border border-border bg-surface text-xs hover:bg-subtle inline-flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
          </div>
        </div>

        {msg && (
          <div className="px-3 py-2 rounded-sm bg-surface border border-border text-xs">{msg}</div>
        )}

        {/* KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-surface border border-border rounded-md p-4">
            <div className="text-[11px] uppercase tracking-wider text-muted">Total Users</div>
            <div className="text-2xl font-semibold tabular-nums mt-1">{users.length}</div>
          </div>
          <div className="bg-surface border border-border rounded-md p-4">
            <div className="text-[11px] uppercase tracking-wider text-muted">Connected Sessions</div>
            <div className="text-2xl font-semibold tabular-nums mt-1 text-accent">{sessions.length}</div>
          </div>
          <div className="bg-surface border border-border rounded-md p-4">
            <div className="text-[11px] uppercase tracking-wider text-muted">Locked / Inactive</div>
            <div className="text-2xl font-semibold tabular-nums mt-1">{lockedOrInactiveCount}</div>
          </div>
          <div className="bg-surface border border-border rounded-md p-4">
            <div className="text-[11px] uppercase tracking-wider text-muted">Recent App Events</div>
            <div className="text-2xl font-semibold tabular-nums mt-1">{auditLogs.length}</div>
          </div>
        </div>

        {/* Add User Form */}
        <div className="bg-surface border border-border rounded-md p-4 space-y-3">
          <h2 className="text-sm font-semibold inline-flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-accent" /> Add User
          </h2>
          <form onSubmit={handleAddUser} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
            <input
              required
              placeholder="Full Name"
              value={addForm.fullName}
              onChange={(e) => setAddForm({ ...addForm, fullName: e.target.value })}
              className="h-9 px-2.5 border border-border rounded-sm bg-surface text-xs"
            />
            <input
              required
              type="email"
              placeholder="Email address"
              value={addForm.email}
              onChange={(e) => setAddForm({ ...addForm, email: e.target.value })}
              className="h-9 px-2.5 border border-border rounded-sm bg-surface text-xs"
            />
            <input
              placeholder="Phone (optional)"
              value={addForm.phone}
              onChange={(e) => setAddForm({ ...addForm, phone: e.target.value })}
              className="h-9 px-2.5 border border-border rounded-sm bg-surface text-xs"
            />
            <select
              value={addForm.branchId}
              onChange={(e) => setAddForm({ ...addForm, branchId: e.target.value })}
              className="h-9 px-2 border border-border rounded-sm bg-surface text-xs"
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
            <select
              value={addForm.role}
              onChange={(e) => setAddForm({ ...addForm, role: e.target.value })}
              className="h-9 px-2 border border-border rounded-sm bg-surface text-xs"
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r.replace("_", " ")}
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <input
                required
                minLength={8}
                type="password"
                placeholder="Temp Password (8+)"
                value={addForm.temporaryPassword}
                onChange={(e) => setAddForm({ ...addForm, temporaryPassword: e.target.value })}
                className="flex-1 min-w-0 h-9 px-2.5 border border-border rounded-sm bg-surface text-xs"
              />
              <button
                type="submit"
                className="h-9 px-3 rounded-sm bg-accent text-white text-xs font-medium hover:bg-accent-hover shrink-0"
              >
                Add
              </button>
            </div>
          </form>
        </div>

        {/* Users Management Table */}
        <div className="bg-surface border border-border rounded-md p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold">Manage Users & Credentials</h2>
            <input
              placeholder="Search name, email, or role..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-64 h-8 px-2.5 border border-border rounded-sm bg-surface text-xs"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-border text-muted uppercase text-[11px]">
                  <th className="py-2 pr-3">User</th>
                  <th className="py-2 pr-3">Role & Branch</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">Live Sessions</th>
                  <th className="py-2 pr-3">Last Login</th>
                  <th className="py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredUsers.map((u) => {
                  const isLocked = Boolean(u.lockedUntil && new Date(u.lockedUntil) > new Date());
                  const branchName = branches.find((b) => b.id === u.branchId)?.name || "All / Unassigned";
                  return (
                    <tr key={u.id} className="hover:bg-subtle/40">
                      <td className="py-2.5 pr-3">
                        <div className="font-medium">{u.fullName}</div>
                        <div className="text-muted font-mono text-[11px]">{u.email}</div>
                        {u.phone && <div className="text-muted text-[11px]">{u.phone}</div>}
                      </td>
                      <td className="py-2.5 pr-3">
                        <div className="font-medium">{u.role}</div>
                        <div className="text-muted text-[11px]">{branchName}</div>
                      </td>
                      <td className="py-2.5 pr-3">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-sm text-[11px] font-medium ${
                            u.status === "ACTIVE" && !isLocked
                              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                              : "bg-red-500/15 text-red-700 dark:text-red-300"
                          }`}
                        >
                          {isLocked ? "LOCKED" : u.status}
                        </span>
                        {u.failedLoginAttempts > 0 && (
                          <div className="text-[11px] text-muted mt-0.5">
                            Failed attempts: {u.failedLoginAttempts}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 pr-3 font-mono">
                        {u.activeSessions > 0 ? (
                          <span className="text-accent font-medium">{u.activeSessions} online</span>
                        ) : (
                          <span className="text-muted">0</span>
                        )}
                      </td>
                      <td className="py-2.5 pr-3 text-muted font-mono text-[11px]">
                        {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : "Never"}
                      </td>
                      <td className="py-2.5 text-right space-x-1.5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => startEdit(u)}
                          className="h-7 px-2 rounded-sm border border-border hover:bg-subtle inline-flex items-center gap-1"
                        >
                          <Edit3 className="w-3 h-3" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setResetTarget(u);
                            setNewPassword("");
                          }}
                          className="h-7 px-2 rounded-sm border border-border hover:bg-subtle inline-flex items-center gap-1"
                        >
                          <KeyRound className="w-3 h-3" /> Password
                        </button>
                        {(isLocked || u.failedLoginAttempts > 0) && (
                          <button
                            type="button"
                            onClick={() => handleUnlock(u)}
                            className="h-7 px-2 rounded-sm border border-border text-accent hover:bg-subtle inline-flex items-center gap-1"
                          >
                            <Unlock className="w-3 h-3" /> Unlock
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Edit User Inline Modal / Panel */}
        {editing && (
          <div className="bg-surface border border-accent rounded-md p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Edit User: {editing.email}</h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="text-xs text-muted hover:text-ink"
              >
                Cancel
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
              <input
                required
                value={editForm.fullName}
                onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                placeholder="Full Name"
                className="h-9 px-2.5 border border-border rounded-sm bg-surface text-xs"
              />
              <input
                value={editForm.phone}
                onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                placeholder="Phone"
                className="h-9 px-2.5 border border-border rounded-sm bg-surface text-xs"
              />
              <select
                value={editForm.branchId}
                onChange={(e) => setEditForm({ ...editForm, branchId: e.target.value })}
                className="h-9 px-2 border border-border rounded-sm bg-surface text-xs"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
              <select
                value={editForm.role}
                onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}
                className="h-9 px-2 border border-border rounded-sm bg-surface text-xs"
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r.replace("_", " ")}
                  </option>
                ))}
              </select>
              <select
                value={editForm.status}
                onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                className="h-9 px-2 border border-border rounded-sm bg-surface text-xs"
              >
                <option value="ACTIVE">ACTIVE</option>
                <option value="INACTIVE">INACTIVE</option>
                <option value="SUSPENDED">SUSPENDED</option>
              </select>
              <button
                type="submit"
                className="h-9 px-3 rounded-sm bg-accent text-white text-xs font-medium hover:bg-accent-hover"
              >
                Save Changes
              </button>
            </form>
          </div>
        )}

        {/* Reset Password Panel */}
        {resetTarget && (
          <div className="bg-surface border border-accent rounded-md p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Reset Password for {resetTarget.email}</h3>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="text-xs text-muted hover:text-ink"
              >
                Cancel
              </button>
            </div>
            <form onSubmit={handleResetPassword} className="flex flex-wrap gap-2">
              <input
                required
                minLength={8}
                type="password"
                placeholder="New Temporary Password (min 8 chars)"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="flex-1 min-w-[240px] h-9 px-2.5 border border-border rounded-sm bg-surface text-xs"
              />
              <button
                type="submit"
                className="h-9 px-4 rounded-sm bg-accent text-white text-xs font-medium hover:bg-accent-hover"
              >
                Reset & Force Re-Login
              </button>
            </form>
          </div>
        )}

        {/* Real-time Connected Sessions + Live App Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-surface border border-border rounded-md p-4 space-y-3">
            <h2 className="text-sm font-semibold inline-flex items-center gap-2">
              <Wifi className="w-4 h-4 text-accent" /> Connected Users ({sessions.length})
            </h2>
            {sessions.length === 0 ? (
              <p className="text-xs text-muted">No active sessions found.</p>
            ) : (
              <div className="divide-y divide-border text-xs">
                {sessions.map((s) => (
                  <div key={s.id} className="py-2.5 flex items-start justify-between gap-2">
                    <div className="space-y-0.5 min-w-0">
                      <div className="font-medium">
                        {s.fullName} <span className="text-muted font-normal">({s.role})</span>
                      </div>
                      <div className="font-mono text-[11px] text-muted truncate">{s.email}</div>
                      <div className="text-[11px] text-muted truncate">
                        IP: {s.ipAddress || "unknown"} · Connected{" "}
                        {new Date(s.connectedAt).toLocaleString()}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRevokeSession(s.id)}
                      className="h-7 px-2 rounded-sm border border-border text-error hover:bg-red-500/10 inline-flex items-center gap-1 shrink-0"
                    >
                      <LogOut className="w-3 h-3" /> Disconnect
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-surface border border-border rounded-md p-4 space-y-3">
            <h2 className="text-sm font-semibold inline-flex items-center gap-2">
              <Activity className="w-4 h-4 text-accent" /> Live Operational Activity
            </h2>
            {auditLogs.length === 0 ? (
              <p className="text-xs text-muted">No recent operational events recorded yet.</p>
            ) : (
              <div className="divide-y divide-border text-xs max-h-[360px] overflow-y-auto">
                {auditLogs.map((log) => (
                  <div key={log.id} className="py-2 flex items-start justify-between gap-2">
                    <div>
                      <div className="font-medium">
                        {log.action} · <span className="text-muted">{log.entityType}</span>
                      </div>
                      {log.details && <div className="text-[11px] text-muted">{log.details}</div>}
                    </div>
                    <span className="font-mono text-[11px] text-muted shrink-0">
                      {new Date(log.createdAt).toLocaleTimeString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
