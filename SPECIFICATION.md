# StudyZone Management System — Frozen Product & Engineering Specification

- **Product:** StudyZone Management System
- **Version:** 2.0.0
- **Status:** Frozen Initial Development Baseline
- **Architecture:** Standalone Modular Monolith (Java 21 + Spring Boot + PostgreSQL + Redis + Next.js + React Konva)
- **Primary Product Focus:** Visual study space management, seat allocation, shift scheduling, student/member registration, membership subscriptions, billing & expenses, fee reminders, QR membership cards, attendance, and business analytics.
- **Boundary:** Standalone product. Completely independent of LibraryOS v1.0. Traditional book cataloging, issuing, returns, and digital library management are explicitly out of scope.
- **Default Locale / Currency / Timezone:** `en-IN`, `INR`, `Asia/Kolkata` (UTC stored in DB).

## Specification Change Request Log

| CR ID | Reason | Impacted Requirements | Architecture Impact | DB Impact | Security Impact | Testing Impact | Cost Impact | Approval Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| CR-000 | Initial frozen baseline V2.0.0 | All P0, P1, P2 | Modular Monolith | PostgreSQL + Flyway | Tenant isolation + RBAC | Full Pyramid | Cost-conscious single-VPS default | Approved (Baseline) |
