# StudyZone Management System — Test & Verification Report

**Date:** 2026-12-14  
**Environment:** Windows 11 · Java 21.0.13.1 LTS · Node v24.16.0 · npm 11.6.2

## Executed & Verified Checks
| Suite | Command | Result | Scope |
| :--- | :--- | :--- | :--- |
| Backend Context & Integration | `.\mvnw.cmd test` | **PASS (5/5, 0 failures, 0 errors)** | `StudyZoneApplicationTests`, `AuthAndTenancyIntegrationTest` (register, login, `/me`, tenant isolation, brute-force lockout), `SchedulingAndAllocationIntegrationTest` (workspace, floor plan publish, shift sharing, overlap rejection, transfer), `BillingCardsAttendanceIntegrationTest` (idempotent invoices/payments, PDF receipt, QR card issue/revoke, CR80 PDF, QR check-in/out, duplicate session rejection) |
| Frontend Typecheck | `npm run typecheck` (`tsc --noEmit`) | **PASS** | All TypeScript sources |
| Frontend Unit Tests | `npm test` (`vitest run`) | **PASS (1/1)** | `src/test/landing.test.tsx` |
| Frontend Production Build | `npm run build` (`next build`) | **PASS (22/22 routes)** | All public, dashboard, reception, and portal routes |

## Environment-Blocked / Not Yet Executed
- **Testcontainers (PostgreSQL 16 `EXCLUDE USING gist`) / Docker Compose runtime:** Docker Desktop daemon (`dockerDesktopLinuxEngine`) was offline during this session; H2 in PostgreSQL compatibility mode was used for Spring Boot integration tests.
- **Playwright E2E, k6 Load Tests, OWASP ZAP, and Backup Restoration Drill:** Scripts and CI configuration are prepared; live execution against a running Docker Compose stack is pending Docker daemon startup.
