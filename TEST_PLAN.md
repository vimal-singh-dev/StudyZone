# StudyZone Management System — Test Plan

## 1. Objectives & Scope
Verify functional correctness, multi-tenant security isolation, database concurrency invariants, financial accuracy, and frontend build/UI integrity across all P0 and P1 modules.

---

## 2. Test Levels & Tooling

| Level | Tooling | Scope | Target |
| :--- | :--- | :--- | :--- |
| **Backend Unit & Integration** | JUnit 5, Spring Boot Test (`MockMvc`), H2 (`MODE=PostgreSQL`), JaCoCo | Auth, tenant isolation, shift overlap, atomic swap, billing, cards, attendance | >=85% line / >=75% branch (CI gate + local `.\mvnw.cmd verify`) |
| **Frontend Static & Unit** | TypeScript (`tsc --noEmit`), ESLint (`next lint`), Vitest + React Testing Library | Type safety, lint rules, UI/store/component unit tests | Zero errors, all tests passing |
| **Production Build Verification** | `next build`, Spring Boot `repackage` | All 22 Next.js routes & executable JAR packaging | Exit code 0 |
| **E2E & Browser QA** | Playwright / live browser verification | Registration, login, floor editor, live floor plan, billing, cards, attendance | Critical P0 user journeys |
| **Security & Dependency Checks** | `npm audit`, repository secret scan, Spring Security tests | Exposed secrets, known CVEs, RBAC & cross-tenant isolation | Zero exposed secrets; documented CVE triage |
| **Performance & Recovery** | k6 scripts (`tests/performance/`), pg_dump/restore (`scripts/`) | Load/stress benchmarks & isolated restore drill | Pre-production sign-off required where local Docker is available |

---

## 3. Mandatory Test Scenarios
1. **Tenant Isolation:** Tenant B cannot read or mutate Tenant A's members, seats, invoices, or allocations (`404`/`403`).
2. **Shift Sharing & Overlap Rejection:** Two non-overlapping shifts on one seat succeed; overlapping shift allocation fails cleanly.
3. **Atomic Seat Swap:** Two active allocations swap seats atomically inside one transaction without triggering `EXCLUDE USING gist` mid-swap.
4. **Idempotent Billing & Payments:** Duplicate payment requests with identical `Idempotency-Key` do not create duplicate ledger entries.
5. **QR Card & Attendance:** Revoked cards are rejected on check-in; duplicate active check-ins are blocked.
6. **Frontend Build & Route Generation:** All public, owner/manager, reception, and member portal routes compile cleanly.
