# Database Design & Relationships (PostgreSQL 16 + Flyway)

## 1. Core Design Principles
- **Timestamps:** All timestamps stored in UTC (`TIMESTAMPTZ`). Institutional display/scheduling uses `tenants.timezone` (default `Asia/Kolkata`).
- **Currency:** `NUMERIC(12,2)` with `tenants.currency` (default `INR`).
- **Tenant Isolation:** Every business table includes `tenant_id UUID NOT NULL REFERENCES tenants(id)`.
- **Optimistic Locking:** Mutable entities include `version BIGINT NOT NULL DEFAULT 0`.
- **Financial Safety:** No `ON DELETE CASCADE` on financial tables (`invoices`, `payments`, `financial_ledger`, `expenses`).

## 2. Entity Relationship Overview

```mermaid
erDiagram
    TENANTS ||--o{ BRANCHES : has
    TENANTS ||--o{ USERS : has
    BRANCHES ||--o{ BUILDINGS : contains
    BUILDINGS ||--o{ FLOORS : contains
    FLOORS ||--o{ ROOMS : contains
    ROOMS ||--o{ FLOOR_PLANS : has
    ROOMS ||--o{ SEATS : contains
    BRANCHES ||--o{ SHIFTS : defines
    BRANCHES ||--o{ MEMBERS : registers
    BRANCHES ||--o{ MEMBERSHIP_PLANS : offers
    MEMBERS ||--o{ MEMBERSHIPS : subscribes
    MEMBERSHIP_PLANS ||--o{ MEMBERSHIPS : templates
    SEATS ||--o{ SEAT_ALLOCATIONS : assigned
    MEMBERS ||--o{ SEAT_ALLOCATIONS : occupies
    SHIFTS ||--o{ SEAT_ALLOCATIONS : schedules
    MEMBERSHIPS ||--o{ INVOICES : bills
    INVOICES ||--o{ PAYMENTS : receives
    MEMBERS ||--o{ MEMBERSHIP_CARDS : holds
    MEMBERS ||--o{ ATTENDANCE_RECORDS : logs
    BRANCHES ||--o{ EXPENSES : incurs
```

## 3. Critical Business Invariants
1. **No Overlapping Active Allocations:** Enforced via `EXCLUDE USING gist (seat_id WITH =, allocation_range WITH &&) WHERE (status = 'ACTIVE')`.
2. **No Duplicate Active Attendance:** Unique partial index `CREATE UNIQUE INDEX uq_active_attendance ON attendance_records(tenant_id, member_id) WHERE check_out_at IS NULL`.
3. **Idempotent Financial Operations:** Unique index on `(tenant_id, idempotency_key)` for `payments` and `invoices`.
4. **Historical Price Snapshots:** `memberships.agreed_price` and `membership_plans.price` are decoupled on creation so plan price updates never mutate existing subscriptions.
5. **Opaque QR Tokens:** `membership_cards.qr_token_hash` stores SHA-256 hash of an opaque random token; raw PII is never encoded into QR codes.
