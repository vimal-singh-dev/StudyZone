# Changelog

## [2.0.0] - 2026-12-14
### Added
- Frozen StudyZone V2.0.0 standalone modular monolith specification & architecture.
- Java 21 + Spring Boot 3.4 backend with Flyway PostgreSQL schema (`V1__init_schema.sql` with `btree_gist` exclusion constraints).
- Modules: Identity, Tenancy, Branches, Workspace, FloorPlans, Seating, Scheduling, Members, Memberships, Billing, Payments, Expenses, Cards (ZXing + PDFBox), Attendance, Notifications, Reservations, Analytics, Audit, Admin.
- Next.js 15 TypeScript PWA frontend with Japanese-minimalism design system, React Konva floor plan editor, live floor plan, member directory, billing, attendance, reception kiosk, analytics, and member portal.
- Docker Compose (dev + prod), Nginx, Prometheus, backup/restore scripts, and GitHub Actions CI.
