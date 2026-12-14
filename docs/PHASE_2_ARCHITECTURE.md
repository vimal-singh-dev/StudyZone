# Phase 2: Modular Monolith Architecture

## 1. Architectural Style
StudyZone V2.0.0 is built as a **Modular Monolith** using Java 21 LTS and Spring Boot 3.4.x, backed by PostgreSQL 16 (authoritative source of truth) and Redis 7 (rate limiting, short-lived caching, SSE/WebSocket pub-sub coordination).

```mermaid
flowchart TB
    Client["Next.js 15 PWA + React Konva"] --> Nginx["Nginx Reverse Proxy (TLS, Security Headers, Rate Limit)"]
    Nginx --> API["Spring Boot Modular Monolith (/api/v1 & /api/v1/events)"]
    API --> PG["PostgreSQL 16 (Authoritative Ledger, Exclusion Constraints, Outbox)"]
    API --> Redis["Redis 7 (Rate Limit, Session/Cache, Pub/Sub)"]
    API --> S3["S3-Compatible Storage (Photos, PDFs, Backups)"]
    API --> Scheduler["Scheduled Workers (Outbox Relay, Reminders, Expiry)"]
    API --> Prom["Prometheus + Grafana + Actuator"]
```

## 2. Business Modules & Boundaries (`com.studyzone.modules.*`)

| Module | Package | Responsibilities | Data Ownership |
| :--- | :--- | :--- | :--- |
| **Identity** | `identity` | Auth, registration, password reset, MFA, JWT/HttpOnly cookies, sessions, login throttling | `users`, `user_sessions`, `password_reset_tokens`, `role_assignments` |
| **Tenancy** | `tenancy` | Tenant onboarding, business profile, branding, SaaS plans & limits | `tenants`, `tenant_subscriptions`, `saas_plans` |
| **Branches** | `branches` | Branch CRUD, operating hours, holidays, closure periods | `branches`, `branch_closures` |
| **Workspace** | `workspace` | Physical hierarchy: buildings, floors, reading rooms, zones | `buildings`, `floors`, `rooms`, `zones` |
| **FloorPlans** | `floorplans` | Layout editor JSON geometry, draft/published versions, optimistic locking | `floor_plans`, `floor_plan_versions`, `floor_plan_elements` |
| **Seating** | `seating` | Persistent seat entities, physical condition, maintenance status | `seats`, `seat_maintenance_logs` |
| **Scheduling** | `scheduling` | Shifts (incl. cross-midnight), seat allocations, transfers, swaps, exclusion constraints | `shifts`, `seat_allocations`, `seat_transfers` |
| **Members** | `members` | Member directory, duplicate detection, configurable fields, archival | `members`, `member_notes` |
| **Memberships** | `memberships` | Plans, pricing snapshots, subscriptions, freeze/reactivate/renew/cancel | `membership_plans`, `memberships` |
| **Reservations** | `reservations` | Advance bookings, temporary holds, waiting list, auto-expiry | `reservations`, `waitlist_entries` |
| **Billing** | `billing` | Invoices, line items, discounts, late charges, financial ledger | `invoices`, `invoice_items`, `financial_ledger` |
| **Payments** | `payments` | Cash/UPI/Bank/Gateway payments, refunds, deposits, idempotency, webhooks | `payments`, `payment_allocations`, `refunds` |
| **Expenses** | `expenses` | Branch operating expenses (rent, electricity, salaries, maintenance) | `expenses` |
| **Cards** | `cards` | Opaque revocable QR tokens, ZXing QR, PDFBox CR80/A4 cards | `membership_cards` |
| **Attendance** | `attendance` | QR/manual check-in/out, active session guard, cross-midnight duration | `attendance_records` |
| **Notifications** | `notifications` | Reminder schedules, templates, transactional outbox, delivery logs | `reminder_rules`, `outbox_events`, `notifications`, `delivery_logs` |
| **Analytics** | `analytics` | Real-time & historical SQL aggregations, exports | Read-only views/queries across modules |
| **Audit** | `audit` | Immutable security & operational audit trail | `audit_logs` |
| **Administration** | `admin` | Platform super-admin operations & support access audit | `support_access_logs` |

## 3. Dependency Rules & Communication
1. Modules communicate synchronously via **public Service/Facade interfaces** (never directly accessing another module's `@Repository` or JPA `@Entity`).
2. Cross-module side effects (e.g., Payment recorded → Cancel pending reminders → Publish SSE event) use **Spring ApplicationEvents** inside the transaction or the **Transactional Outbox** (`outbox_events` table) for reliable async processing.
3. Every request passes through `TenantContextFilter` and `JwtAuthenticationFilter` which bind `TenantContext` (tenantId, userId, role, branchIds) from verified server-side tokens.

## 4. Seat Allocation & Transfer Sequence

```mermaid
sequenceDiagram
    actor Manager
    participant UI as Floor Plan UI
    participant API as SchedulingController
    participant Svc as AllocationService
    participant DB as PostgreSQL (EXCLUDE GIST)
    participant Outbox as Outbox + SSE

    Manager->>UI: Select Seat & Assign/Transfer Member
    UI->>API: POST /api/v1/allocations (or /transfers)
    API->>Svc: @Transactional execute()
    Svc->>DB: Validate branch, seat status, shift, membership
    Svc->>DB: INSERT/UPDATE seat_allocations (tstzrange)
    Note over DB: Exclusion constraint rejects any overlap atomically
    Svc->>DB: INSERT audit_logs & outbox_events
    DB-->>Svc: Commit OK
    Svc-->>Outbox: Broadcast SeatUpdatedEvent (branch-scoped)
    API-->>UI: 200 OK (Updated Allocation DTO)
```
