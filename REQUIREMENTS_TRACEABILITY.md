# StudyZone Management System — Requirements Traceability Matrix

## Audit Scope
This matrix maps the StudyZone v1.0/v2.0 specification requirements (P0, P1, P2) to actual implemented modules, verification test cases, observed evidence, and release status as of the **Final Production Readiness Audit (2026-12-16)**.

---

## P0 Core Requirements

| Req ID | Requirement | Implementation Location | Verification / Test Case | Status | Notes / Defects |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **REQ-P0-01** | Authentication & Session Management | `backend/.../identity/AuthController.java`, `AuthService.java`, `JwtService.java`, `SecurityConfig.java`, `frontend/src/app/login/page.tsx`, `register/page.tsx` | `TenantIsolationAndAuthIntegrationTest`, E2E browser login/register checks | **Implemented & Verified** | HttpOnly refresh cookie + short-lived JWT access token; BCrypt(12); security headers hardened in audit. Email verification & MFA are not yet enforced (documented in `KNOWN_LIMITATIONS.md`). |
| **REQ-P0-02** | Multi-Tenant Isolation | `TenantContext.java`, `JwtAuthenticationFilter.java`, `tenant_id` on all domain tables (`V1__init_schema.sql`) | `TenantIsolationAndAuthIntegrationTest` (cross-tenant access returns 404/403) | **Implemented & Verified** | Every repository query is scoped by `tenantId` extracted from authenticated JWT claims, never client payload. |
| **REQ-P0-03** | Branch Management | `backend/.../branches/`, `frontend/src/app/dashboard/branches/` | Backend API + browser QA | **Implemented & Verified** | Multi-branch creation and branch-scoped filtering operational. |
| **REQ-P0-04** | Visual Floor Plan Editor | `backend/.../floorplans/`, `frontend/src/app/dashboard/editor/page.tsx` (React Konva + Zustand) | Frontend unit/build + browser QA | **Implemented & Verified** | Supports desks, cabins, walls, doors, windows, AC, fans, lockers, resize, rotate, undo/redo, snap-to-grid, draft & publish versioning. |
| **REQ-P0-05** | Interactive Live Floor Plan & Seat Allocation | `backend/.../seating/`, `backend/.../scheduling/SchedulingService.java`, `frontend/src/app/dashboard/floor-plan/page.tsx` | `SchedulingAndAllocationIntegrationTest` | **Implemented & Verified** | Shift-sharing, overlap rejection, PostgreSQL `EXCLUDE USING gist` constraint (`V1__init_schema.sql`), contextual seat panel. |
| **REQ-P0-06** | Shift Management | `backend/.../scheduling/ShiftController.java`, `frontend/src/app/dashboard/shifts/page.tsx` | `SchedulingAndAllocationIntegrationTest` | **Implemented & Verified** | Supports recurring time windows including cross-midnight shifts. |
| **REQ-P0-07** | Member Registration & Directory | `backend/.../members/`, `frontend/src/app/dashboard/members/` | `TenantIsolationAndAuthIntegrationTest`, `BillingCardsAttendanceIntegrationTest` | **Implemented & Verified** | Mobile validation, duplicate checks, search, filtering, profile & history. |
| **REQ-P0-08** | Membership Plans & Lifecycle | `backend/.../memberships/`, `frontend/src/app/dashboard/plans/page.tsx` | `BillingCardsAttendanceIntegrationTest`, browser QA | **Implemented & Verified** | Create, edit, renew, freeze, suspend, historical pricing snapshot on `memberships`. |
| **REQ-P0-09** | Seat Transfers & Atomic Swaps | `backend/.../scheduling/SchedulingService.java` (`transfer`, `swap`) | `SchedulingAndAllocationIntegrationTest` | **Implemented & Verified** | Fixed during audit so `swap()` transitions `SWAPPING` -> `ACTIVE` safely under PostgreSQL `EXCLUDE USING gist`. |
| **REQ-P0-10** | Billing, Invoices, Payments & Receipts | `backend/.../billing/`, `backend/.../payments/`, `frontend/src/app/dashboard/billing/page.tsx`, `invoices/page.tsx` | `BillingCardsAttendanceIntegrationTest` | **Implemented & Verified** | `NUMERIC(12,2)`, idempotency keys (`uq_invoice_idempotency`, `uq_payment_idempotency`), PDF receipts via Apache PDFBox. |
| **REQ-P0-11** | Fee Reminders & Notifications | `backend/.../notifications/`, `frontend/src/app/dashboard/reminders/page.tsx` | Backend API + scheduler config | **Implemented (Sandbox)** | In-app notifications & reminder records active; external SMS/email providers run in sandbox/mock mode until credentials are configured. |
| **REQ-P0-12** | Membership Cards & QR Verification | `backend/.../cards/`, `frontend/src/app/dashboard/cards/page.tsx` | `BillingCardsAttendanceIntegrationTest` | **Implemented & Verified** | ZXing QR generation using opaque revocable verification tokens, PDF/PNG card export, card revocation. |
| **REQ-P0-13** | Attendance Management | `backend/.../attendance/`, `frontend/src/app/dashboard/attendance/page.tsx`, `reception/page.tsx` | `BillingCardsAttendanceIntegrationTest` | **Implemented & Verified** | QR check-in/out, duplicate active check-in prevention (`uq_active_attendance`), duration tracking. |
| **REQ-P0-14** | Basic Analytics & Reporting | `backend/.../analytics/`, `frontend/src/app/dashboard/analytics/page.tsx`, `overview/page.tsx` | Backend aggregation queries + Recharts UI | **Implemented & Verified** | Derived strictly from live database records (occupancy, revenue, collections, dues). |
| **REQ-P0-15** | Security Controls | `SecurityConfig.java`, `JwtAuthenticationFilter.java`, `GlobalExceptionHandler.java` | `TenantIsolationAndAuthIntegrationTest`, secret scan, `npm audit` | **Implemented (With Caveats)** | Security headers added in audit. `npm audit` reports 7 advisories in Next.js/dev toolchain (see `SECURITY_REPORT.md`). |
| **REQ-P0-16** | Database Migrations & Backups | `V1__init_schema.sql`, `scripts/backup.sh`, `scripts/restore.sh`, `docs/BACKUP_RESTORE_GUIDE.md` | Flyway schema applied to Supabase PG17 & Railway PG18 | **Implemented (Restore Drill Pending)** | Scripts exist; isolated local restore drill blocked by offline Docker Desktop daemon (`KNOWN_LIMITATIONS.md`). |

---

## P1 & P2 Requirements Summary

| Req ID | Requirement | Priority | Status | Notes |
| :--- | :--- | :--- | :--- | :--- |
| **REQ-P1-01** | Reservations & Waiting Lists | P1 | **Implemented** | `backend/.../reservations/`, `frontend/src/app/dashboard/reservations/page.tsx` |
| **REQ-P1-02** | Expense Tracking | P1 | **Implemented** | `backend/.../expenses/`, `frontend/src/app/dashboard/expenses/page.tsx` |
| **REQ-P1-03** | Member Self-Service Portal | P1 | **Implemented** | `frontend/src/app/member/page.tsx` |
| **REQ-P1-04** | Multi-Tenant SaaS Admin / Audit Logs | P1 | **Implemented** | `backend/.../audit/`, `backend/.../admin/`, `frontend/src/app/dashboard/audit/page.tsx` |
| **REQ-P2-01** | WhatsApp / SMS / Live Payment Gateway / RFID | P2 | **Deferred / Provider Stub** | Provider abstractions present; live external gateways intentionally disabled in sandbox. |
