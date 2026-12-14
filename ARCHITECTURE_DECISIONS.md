# Architecture Decision Records (ADRs)

## ADR-001: Modular Monolith over Microservices
- **Status:** Accepted
- **Context:** StudyZone requires strong transactional consistency (seat allocations, atomic swaps, financial ledger, outbox) and low operating cost (~₹3,500–₹5,500/month).
- **Decision:** Build a single deployable Spring Boot 3.4 modular monolith with strict package boundaries.
- **Consequences:** Zero distributed transaction overhead, single-VPS deployment, easy local development.

## ADR-002: PostgreSQL Exclusion Constraints for Seat Overlap Prevention
- **Status:** Accepted
- **Context:** Multiple members can share one seat across non-overlapping shifts, and concurrent requests must never double-book a seat.
- **Decision:** Use PostgreSQL `btree_gist` extension with `EXCLUDE USING gist (seat_id WITH =, active_period WITH &&) WHERE (status = 'ACTIVE')` using half-open intervals `[start, end)`.
- **Consequences:** Database guarantees zero overlapping active allocations even under high concurrency.

## ADR-003: Separate Floor Plan Geometry from Operational Seat State
- **Status:** Accepted
- **Context:** Floor plan layout edits (moving desks, renaming rooms, draft vs. published versions) must not break active member allocations or historical attendance/billing.
- **Decision:** Store canvas geometry in `floor_plan_elements` (versioned JSON/rows) linked via persistent `seat_id` UUID to `seats` and `seat_allocations`. Deletion of a seat with active/future allocations is blocked.

## ADR-004: Immutable Financial Ledger with Compensating Transactions
- **Status:** Accepted
- **Context:** Study libraries require trustworthy accounting where cash collections, partial payments, and refunds cannot be silently erased.
- **Decision:** Use `BigDecimal` (`NUMERIC(12,2)`), idempotency keys on payment/invoice creation, and append-only `financial_ledger` entries. Corrections use refunds or credit/debit adjustments.

## ADR-005: HttpOnly Cookie + Bearer Support with Tenant-Bound Claims
- **Status:** Accepted
- **Context:** Browser clients need XSS-resilient authentication; API/mobile/tests also benefit from clean token handling.
- **Decision:** Issue signed JWT access & refresh tokens stored in `HttpOnly`, `SameSite=Lax`, `Secure` (in prod) cookies, with server-side session tracking in `user_sessions` for instant revocation.

## ADR-006: React Konva for Visual Floor Plan & Zustand for Editor State
- **Status:** Accepted
- **Context:** 500+ seats on a single floor require smooth pan/zoom, snap-to-grid, rotation, and multi-select without DOM lag.
- **Decision:** Use React Konva for HTML5 Canvas rendering, Zustand for local undo/redo editor history, and a parallel keyboard-accessible list view for WCAG 2.2 AA compliance.
