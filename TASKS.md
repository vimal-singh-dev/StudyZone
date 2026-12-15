# StudyZone Management System — Master Task Tracker

## Milestone 1: Foundation & Planning
- [x] Inspect workspace and local toolchain
- [x] Initialize Git repository and connect `origin` (`https://github.com/vimal-singh-dev/StudyZone.git`)
- [x] Phase 0: Market Research & Feasibility (`docs/PHASE_0_MARKET_RESEARCH.md`)
- [x] Phase 1: PRD, SRS, Personas, User Stories, Acceptance Criteria, Roadmap (`docs/PHASE_1_REQUIREMENTS_AND_PLANNING.md`)
- [x] Phase 2: Modular Monolith Architecture, ADRs, Sequence & Deployment Diagrams (`docs/PHASE_2_ARCHITECTURE.md`, `ARCHITECTURE_DECISIONS.md`)
- [x] Database Schema & ER Design (`docs/DATABASE_DESIGN.md`)
- [x] Phase 3: UI/UX & Japanese Minimalism Design System (`docs/DESIGN_SYSTEM.md`)

## Milestone 2: Monorepo Initialization (Phase 4)
- [x] Create monorepo directory structure (`frontend/`, `backend/`, `infrastructure/`, `tests/`, `scripts/`, `docs/`, `.github/workflows/`)
- [x] Initialize Spring Boot 3.4 (Java 21) backend with Maven Wrapper, Flyway, PostgreSQL, Redis, Actuator, OpenAPI
- [x] Initialize Next.js 15 (App Router, TypeScript, Tailwind CSS, Radix, React Konva, Zustand, TanStack Query, Recharts, PWA)
- [x] Configure Docker Compose (`docker-compose.yml`, `docker-compose.prod.yml`), `.env.example`, `README.md`

## Milestone 3: Core P0 Modules (Phases 5–11)
- [x] Phase 5: Identity, Authentication, RBAC, Branch-scoped & Tenant-scoped Authorization
- [ ] Phase 6: Workspace (Buildings, Floors, Rooms, Zones) & Visual Floor Plan Editor (React Konva)
- [ ] Phase 7: Live Visual Seat Management, Shift & Allocation Engine (PostgreSQL exclusion constraints)
- [ ] Phase 8: Member Management, Membership Plans, Seat Transfers & Atomic Swaps
- [ ] Phase 9: Billing, Invoices, Payments, Financial Ledger & Expenses
- [ ] Phase 10: QR Membership Cards (ZXing + PDFBox CR80/A4) & Attendance (QR/Manual/Kiosk)
- [ ] Phase 11: Notifications & Fee Reminders (Transactional Outbox + Scheduled Jobs)

## Milestone 4: P1 Modules & SaaS Administration
- [ ] Reservations & Waiting Lists
- [ ] Member Self-Service Portal
- [ ] Analytics & Reporting (Real DB aggregations + CSV/Excel/PDF exports)
- [ ] Multi-Tenant SaaS Administration

## Milestone 5: Verification, DevOps & Documentation
- [ ] Backend unit & integration tests (JUnit 5, Mockito, MockMvc)
- [ ] Frontend unit & E2E tests (Vitest, RTL, Playwright, axe-core)
- [ ] Security, Performance (k6), Visual QA scripts & reports
- [ ] CI/CD GitHub Actions workflows, Prometheus/Grafana, Backup/Restore scripts
- [ ] Complete all required documentation & final quality audit
