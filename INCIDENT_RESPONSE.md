# StudyZone Management System — Incident Response Procedure

## 1. Severity Classification
- **SEV-1 (Critical):** Complete outage, cross-tenant data exposure, or confirmed data/financial corruption. Response: Immediate (< 15 min).
- **SEV-2 (High):** Core workflow broken (login, seat allocation, payment recording) for multiple tenants. Response: < 1 hour.
- **SEV-3 (Medium):** Non-blocking UI bug, single-report export error, or degraded performance. Response: Next business day.

---

## 2. Triage & Containment Steps
1. **Verify Scope:** Check `GET /actuator/health`, Vercel deployment status, Railway backend logs, and PostgreSQL availability.
2. **Contain:**
   - If a recent deploy caused the issue: execute [ROLLBACK_GUIDE.md](ROLLBACK_GUIDE.md) immediately.
   - If a credential or JWT secret is suspected compromised: rotate `JWT_SECRET` (invalidates active sessions), database password, and third-party API keys.
   - If a single tenant or account is abusing endpoints: suspend account/tenant via admin controls and inspect `audit_logs`.
3. **Preserve Evidence:** Export Railway/Vercel logs and relevant `audit_logs` rows before restarting containers.
4. **Recover & Verify:** Confirm `/actuator/health` returns `UP`, run smoke tests (login, floor plan load, check-in), and record a post-incident summary.
