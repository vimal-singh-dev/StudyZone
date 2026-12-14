"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { apiFetch, ApiError } from "@/lib/api";
import { FileDown } from "lucide-react";

interface Invoice {
  id: string;
  invoiceNumber: string;
  memberId: string;
  totalAmount: number;
  paidAmount: number;
  dueDate: string;
  status: string;
}

interface Payment {
  id: string;
  receiptNumber: string;
  amount: number;
  method: string;
  status: string;
  paidAt: string;
}

interface Expense {
  id: string;
  category: string;
  amount: number;
  expenseDate: string;
  vendorName: string | null;
}

interface Member {
  id: string;
  fullName: string;
  memberCode: string;
}

export default function BillingPage() {
  const [branchId, setBranchId] = useState("");
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [payForm, setPayForm] = useState({ memberId: "", invoiceId: "", amount: "1200", method: "CASH" });
  const [expForm, setExpForm] = useState({ category: "ELECTRICITY", amount: "", vendorName: "" });
  const [msg, setMsg] = useState<string | null>(null);

  const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api/v1";

  async function load() {
    const branches = await apiFetch<{ id: string }[]>("/branches");
    const bId = branchId || branches[0]?.id;
    if (!bId) return;
    setBranchId(bId);
    const [invs, pays, exps, mems] = await Promise.all([
      apiFetch<Invoice[]>(`/invoices?branchId=${bId}`),
      apiFetch<Payment[]>(`/payments?branchId=${bId}`),
      apiFetch<Expense[]>(`/expenses?branchId=${bId}`),
      apiFetch<Member[]>(`/members?branchId=${bId}`),
    ]);
    setInvoices(invs);
    setPayments(pays);
    setExpenses(exps);
    setMembers(mems);
  }

  useEffect(() => {
    load().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleCollectPayment(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    try {
      await apiFetch("/payments", {
        method: "POST",
        headers: { "Idempotency-Key": crypto.randomUUID() },
        body: JSON.stringify({
          memberId: payForm.memberId,
          invoiceId: payForm.invoiceId || null,
          amount: Number(payForm.amount),
          method: payForm.method,
        }),
      });
      setMsg("Payment recorded.");
      await load();
    } catch (err) {
      setMsg(err instanceof ApiError ? err.detail : "Payment failed");
    }
  }

  async function handleAddExpense(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    await apiFetch("/expenses", {
      method: "POST",
      body: JSON.stringify({
        branchId,
        category: expForm.category,
        amount: Number(expForm.amount),
        vendorName: expForm.vendorName,
      }),
    });
    setExpForm({ category: "ELECTRICITY", amount: "", vendorName: "" });
    setMsg("Expense recorded.");
    await load();
  }

  return (
    <AppShell title="Billing, Payments & Expenses">
      <div className="space-y-6">
        {msg && <div className="px-3 py-2 rounded-sm bg-surface border border-border text-xs">{msg}</div>}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <form onSubmit={handleCollectPayment} className="bg-surface border border-border rounded-md p-4 space-y-3">
            <h2 className="text-sm font-semibold">Collect Payment</h2>
            <div className="grid grid-cols-2 gap-2">
              <select required value={payForm.memberId} onChange={(e) => setPayForm({ ...payForm, memberId: e.target.value })} className="col-span-2 h-8 px-2 border border-border rounded-sm text-xs bg-surface">
                <option value="">Select member...</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>{m.fullName} ({m.memberCode})</option>
                ))}
              </select>
              <input required type="number" step="0.01" placeholder="Amount (INR)" value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })} className="h-8 px-2.5 border border-border rounded-sm text-xs" />
              <select value={payForm.method} onChange={(e) => setPayForm({ ...payForm, method: e.target.value })} className="h-8 px-2 border border-border rounded-sm text-xs bg-surface">
                <option value="CASH">Cash</option>
                <option value="UPI">UPI</option>
                <option value="BANK_TRANSFER">Bank Transfer</option>
              </select>
            </div>
            <button type="submit" className="w-full h-8 rounded-sm bg-accent text-white text-xs font-medium hover:bg-accent-hover">
              Record Payment
            </button>
          </form>

          <form onSubmit={handleAddExpense} className="bg-surface border border-border rounded-md p-4 space-y-3">
            <h2 className="text-sm font-semibold">Record Operating Expense</h2>
            <div className="grid grid-cols-3 gap-2">
              <select value={expForm.category} onChange={(e) => setExpForm({ ...expForm, category: e.target.value })} className="h-8 px-2 border border-border rounded-sm text-xs bg-surface">
                <option value="RENT">Rent</option>
                <option value="ELECTRICITY">Electricity</option>
                <option value="INTERNET">Internet</option>
                <option value="SALARIES">Salaries</option>
                <option value="CLEANING">Cleaning</option>
                <option value="MAINTENANCE">Maintenance</option>
                <option value="EQUIPMENT">Equipment</option>
              </select>
              <input required type="number" step="0.01" placeholder="Amount" value={expForm.amount} onChange={(e) => setExpForm({ ...expForm, amount: e.target.value })} className="h-8 px-2.5 border border-border rounded-sm text-xs" />
              <input placeholder="Vendor" value={expForm.vendorName} onChange={(e) => setExpForm({ ...expForm, vendorName: e.target.value })} className="h-8 px-2.5 border border-border rounded-sm text-xs" />
            </div>
            <button type="submit" className="w-full h-8 rounded-sm border border-border text-xs font-medium hover:bg-subtle">
              Add Expense
            </button>
          </form>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-surface border border-border rounded-md p-4">
            <h2 className="text-sm font-semibold mb-3">Recent Payments & Receipts</h2>
            <div className="divide-y divide-border text-xs">
              {payments.length === 0 ? (
                <p className="text-muted py-4">No payments recorded yet.</p>
              ) : (
                payments.map((p) => (
                  <div key={p.id} className="py-2.5 flex items-center justify-between">
                    <div>
                      <span className="font-mono font-medium">{p.receiptNumber}</span>
                      <span className="text-muted ml-2">{p.method}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-semibold">₹{p.amount}</span>
                      <a
                        href={`${apiBase}/payments/${p.id}/receipt.pdf`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-accent hover:underline inline-flex items-center gap-1"
                      >
                        <FileDown className="w-3.5 h-3.5" /> PDF
                      </a>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="bg-surface border border-border rounded-md p-4">
            <h2 className="text-sm font-semibold mb-3">Invoices & Expenses</h2>
            <div className="divide-y divide-border text-xs">
              {invoices.map((inv) => (
                <div key={inv.id} className="py-2 flex items-center justify-between">
                  <span className="font-mono">{inv.invoiceNumber} ({inv.status})</span>
                  <span className="font-mono">₹{inv.paidAmount} / ₹{inv.totalAmount}</span>
                </div>
              ))}
              {expenses.map((ex) => (
                <div key={ex.id} className="py-2 flex items-center justify-between text-error">
                  <span>{ex.category} {ex.vendorName ? `· ${ex.vendorName}` : ""}</span>
                  <span className="font-mono">-₹{ex.amount}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
