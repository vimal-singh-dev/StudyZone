# StudyZone Management System — Test Report (Final Audit)

## 1. Execution Summary (2026-12-16)
All automated verification suites were executed **after** applying the final audit fixes (`SchedulingService.swap` exclusion-safe status transition and `SecurityConfig` HTTP response headers).

| Suite | Command | Outcome | Observed Metrics |
| :--- | :--- | :--- | :--- |
| **Backend (`studyzone-backend`)** | `.\mvnw.cmd verify -B` (Java 21.0.13.1, H2 PostgreSQL mode) | **PASS** (exit 0, 53.3s) | `Tests run: 7, Failures: 0, Errors: 0, Skipped: 0` |
| **Backend Code Coverage (JaCoCo 0.8.12)** | `backend/target/site/jacoco/jacoco.csv` | **MEASURED** | 119 classes; **Lines:** `1396/2047 (68.20%)`; **Branches:** `134/411 (32.60%)` |
| **Frontend Typecheck** | `npm run typecheck` (`tsc --noEmit`) | **PASS** (exit 0) | 0 type errors |
| **Frontend Lint** | `npm run lint` (`next lint`) | **PASS** (exit 0) | `No ESLint warnings or errors` |
| **Frontend Unit Tests** | `npm test` (`vitest run` v3.2.7) | **PASS** (exit 0, 8.99s) | `Test Files: 3 passed (3)`, `Tests: 4 passed (4)` |
| **Frontend Production Build** | `npm run build` (`next build` 15.5.12) | **PASS** (exit 0) | 22/22 static pages generated; First Load JS shared `102 kB` |

---

## 2. Backend Integration Test Cases Verified
- `StudyZoneApplicationTests`: Context startup & Actuator health exposure.
- `TenantIsolationAndAuthIntegrationTest`: Registration, login, JWT issuance, and cross-tenant isolation enforcement.
- `SchedulingAndAllocationIntegrationTest`: Shift sharing, overlapping booking rejection, and atomic two-member seat swap.
- `BillingCardsAttendanceIntegrationTest`: Membership plan/subscription assignment, idempotent invoice/payment creation, QR card issuance/revocation, and attendance check-in/check-out.

---

## 3. Quality Gate Assessment
- **Functional Tests:** All 7 backend integration tests and 4 frontend unit tests pass.
- **Coverage Gap:** JaCoCo line coverage (`68.20%`) and branch coverage (`32.60%`) are below the long-term target (`>=85%` line / `>=75%` branch). Recorded in `KNOWN_LIMITATIONS.md` and `PRODUCTION_READINESS_REPORT.md`.
- **Unexecuted Local Suites (Environment Constraint):** Local Docker Desktop daemon (`dockerDesktopLinuxEngine`) was offline during audit, so Testcontainers PostgreSQL 16 execution and Playwright/k6/OWASP ZAP container runs were not executed locally (schema was verified live on Railway PG18 and Supabase PG17).
