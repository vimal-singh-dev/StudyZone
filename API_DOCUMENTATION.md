# StudyZone Management System — API Documentation

## 1. Overview
- **Base Path:** `/api/v1`
- **Format:** JSON (`application/json`), binary PDF/PNG for receipts and membership cards.
- **Error Format:** RFC 9457-compatible `ProblemDetail` via `GlobalExceptionHandler.java`.
- **Interactive OpenAPI / Swagger UI:** `/swagger-ui.html` and `/v3/api-docs` (enabled in non-restricted profiles).
- **Authentication:** Bearer JWT (`Authorization: Bearer <accessToken>`) + `HttpOnly` refresh token cookie (`studyzone_refresh`).

---

## 2. Public Endpoints (No Auth Required)

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Register a new tenant business, default branch, and owner account |
| `POST` | `/api/v1/auth/login` | Authenticate user and issue access JWT + refresh cookie |
| `POST` | `/api/v1/auth/refresh` | Rotate refresh token and issue new access JWT |
| `POST` | `/api/v1/auth/logout` | Revoke refresh session and clear cookie |
| `POST` | `/api/v1/auth/recover-password` | Request password recovery workflow |
| `GET` | `/actuator/health` | Liveness/readiness health probe |

---

## 3. Authenticated Endpoints (`/api/v1/...`)

| Domain | Base Route | Key Operations |
| :--- | :--- | :--- |
| **Auth / Profile** | `/api/v1/auth/me` | Current user context, role, tenant, branch |
| **Branches & Users** | `/api/v1/branches`, `/api/v1/users` | Branch CRUD, staff creation/listing |
| **Workspace** | `/api/v1/workspace/buildings`, `/floors`, `/rooms` | Spatial hierarchy management |
| **Floor Plans** | `/api/v1/floor-plans` | Save draft, publish layout (syncs `seats` table), version history, restore |
| **Seats & Live Floor** | `/api/v1/seats`, `/api/v1/allocations/live` | Seat inventory, live occupancy & status overlay |
| **Shifts** | `/api/v1/shifts` | Shift definitions (including cross-midnight) |
| **Scheduling** | `/api/v1/allocations` | Assign seat, transfer seat, atomic swap (`POST /swap`), release |
| **Members** | `/api/v1/members` | Register, search, update, archive |
| **Membership Plans** | `/api/v1/plans`, `/api/v1/memberships` | Plan CRUD, assign/renew/freeze/suspend memberships |
| **Reservations** | `/api/v1/reservations` | Advance bookings, holds, conversion/cancellation |
| **Billing & Payments** | `/api/v1/invoices`, `/api/v1/payments`, `/api/v1/expenses` | Invoices, idempotent payments (`Idempotency-Key`), refunds, PDF receipts, expenses |
| **Cards & Attendance** | `/api/v1/cards`, `/api/v1/attendance` | QR card issuance/revocation, PDF/PNG export, QR check-in/check-out |
| **Notifications & Audit** | `/api/v1/notifications`, `/api/v1/audit` | Fee reminders, in-app alerts, audit log queries |
| **Analytics** | `/api/v1/analytics` | Live KPIs, occupancy, collections, revenue breakdowns |

---

## 4. Security Headers & CORS
- `CORS`: Configured via `studyzone.security.cors-allowed-origins`. Allowed methods: `GET, POST, PUT, PATCH, DELETE, OPTIONS`. Allowed headers: `Authorization, Content-Type, Idempotency-Key, X-Correlation-Id`.
- `Response Headers` (configured in `SecurityConfig.java`): `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`.
