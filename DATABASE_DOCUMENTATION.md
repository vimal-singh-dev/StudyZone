# StudyZone Management System — Database Documentation

## 1. Engine & Migration Strategy
- **Authoritative Database:** PostgreSQL 16+ (verified on Railway PostgreSQL 18 and Supabase PostgreSQL 17).
- **Migration Tool:** Flyway (`backend/src/main/resources/db/migration/V1__init_schema.sql`, 444 lines).
- **Test Database:** H2 2.3.232 in `MODE=PostgreSQL` (`application-test.yml`).
- **Time Zone & Currency Defaults:** All timestamps stored as `TIMESTAMPTZ` (UTC). Institutional defaults: `Asia/Kolkata`, `INR`.
- **Extensions Required:** `pgcrypto` (for `gen_random_uuid()`), `btree_gist` (for seat allocation exclusion constraints).

---

## 2. Schema Modules & Tables (23 Tables)

1. **Tenancy & Branches:** `tenants`, `branches`
2. **Identity & Access:** `users`, `refresh_tokens`
3. **Workspace & Floor Plans:** `buildings`, `floors`, `rooms`, `floor_plans`, `seats`
4. **Shifts, Members & Plans:** `shifts`, `members`, `membership_plans`, `memberships`
5. **Scheduling & Transfers:** `seat_allocations`, `seat_transfers`
6. **Billing, Payments & Expenses:** `invoices`, `payments`, `expenses`
7. **Cards & Attendance:** `membership_cards`, `attendance_records`
8. **Reservations, Notifications & Audit:** `reservations`, `notifications`, `audit_logs`

*(See [docs/DATABASE_DESIGN.md](docs/DATABASE_DESIGN.md) for ER relationships and column-level notes.)*

---

## 3. Critical Database Invariants

| Invariant | Enforcement Mechanism | Location |
| :--- | :--- | :--- |
| **Zero Overlapping Active Seat Allocations** | Generated `TSTZRANGE` (`allocation_range`) + `EXCLUDE USING gist (seat_id WITH =, allocation_range WITH &&) WHERE (status = 'ACTIVE')` | `V1__init_schema.sql` L261–270 |
| **Valid Allocation Interval** | `CHECK (end_at > start_at)` | `V1__init_schema.sql` L266 |
| **One Active Check-In Per Member** | Partial unique index `uq_active_attendance ON attendance_records(tenant_id, member_id) WHERE (status = 'CHECKED_IN')` | `V1__init_schema.sql` L378–379 |
| **Idempotent Invoices & Payments** | Unique indexes `uq_invoice_idempotency` and `uq_payment_idempotency` | `V1__init_schema.sql` L310, L332 |
| **Tenant Data Isolation** | Mandatory `tenant_id UUID NOT NULL REFERENCES tenants(id)` on all domain tables + composite tenant-scoped indexes | All tables in `V1__init_schema.sql` |
| **Financial Ledger Integrity** | `NUMERIC(12, 2)` decimal precision; no unsafe `ON DELETE CASCADE` on `invoices`, `payments`, or `expenses` | `V1__init_schema.sql` L291–351 |
| **Optimistic Concurrency** | `version BIGINT NOT NULL DEFAULT 0` (`@Version` in JPA entities) on floor plans, seats, allocations, memberships | `V1__init_schema.sql` |

---

## 4. Audit Finding & Resolution
- **Finding:** `SchedulingService.swap()` previously updated `seatId` on two `ACTIVE` `SeatAllocation` records sequentially, which can violate `EXCLUDE USING gist` on PostgreSQL when both allocations overlap in time.
- **Resolution:** `SchedulingService.swap()` now sets allocation A's status to `SWAPPING` and flushes before reassigning seat IDs and restoring `ACTIVE` status inside the `@Transactional` boundary.
