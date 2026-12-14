# Phase 1: Requirements & Planning (PRD, SRS, Roadmap & Governance)

## 1. Product Requirement Document (PRD) & SRS Summary
StudyZone V2.0.0 is a multi-tenant SaaS & self-hostable study space management platform. It manages the complete lifecycle of physical study spaces: building/floor/room hierarchy, visual floor plan design, shift-based seat allocation, member onboarding, membership plans, billing/payments/expenses, QR membership cards, attendance tracking, automated fee reminders, reservations, member self-service portal, and real-time analytics.

## 2. User Personas

1. **Aarav (Business Owner):** Owns 2 study library branches (350 seats). Needs real-time occupancy, monthly revenue vs. expenses, overdue fee tracking, and staff accountability.
2. **Priya (Branch Manager):** Runs daily operations at a 180-seat branch. Needs fast seat assignments, seat transfers/swaps, shift management, maintenance marking, and renewal handling.
3. **Rohan (Receptionist):** Front-desk operator during peak hours. Needs instant QR check-in/out, fast member lookup, walk-in visitor logging, and authorized cash/UPI collection.
4. **Meera (Accountant):** Reviews invoices, partial payments, security deposits, refunds, and branch expenses. Needs auditable financial ledgers and CSV/Excel/PDF exports.
5. **Kabir (Member / Student):** Preparing for UPSC/GATE. Needs to see his assigned seat on the map, download his QR membership card, track attendance hours, view fee deadlines, and download receipts.
6. **Vikram (Platform Super Admin):** Manages tenant onboarding, SaaS plans, feature limits, and tenant suspension without accessing private member records unnecessarily.

## 3. Feature Priority Matrix & Functional Requirements

### P0 — Mandatory Core (Must be implemented first)
| Req ID | Module | Requirement | Acceptance Criteria (Summary) |
| :--- | :--- | :--- | :--- |
| FR-P0-01 | Identity | Secure Auth, Registration, Password Recovery, Session Management, Login Throttling | HttpOnly JWT/session cookies, BCrypt hashing, rate-limited `/auth/login`, RBAC enforced on backend |
| FR-P0-02 | Tenancy & Branches | Multi-tenant isolation & Branch CRUD | Every query scoped by `tenant_id`; cross-tenant access returns 403/404; branch-scoped permissions |
| FR-P0-03 | Workspace & Floor Plan | Buildings, Floors, Rooms, Zones + Drag-and-drop Konva Editor | Snap-to-grid, zoom/pan, rotation, resize, bulk seat numbering, draft/publish, optimistic locking, keyboard list view |
| FR-P0-04 | Seating & Shifts | Live Floor Plan + Shift-aware Seat Allocation Engine | Color+icon+text status; non-overlapping shifts share a seat; DB exclusion constraint blocks overlaps |
| FR-P0-05 | Members & Plans | Member directory, duplicate check, configurable fields + Membership Plans | Historical price snapshots preserved; plans support hourly/daily/weekly/monthly/quarterly/annual, AC/cabin/locker |
| FR-P0-06 | Transfers & Swaps | Seat transfer & atomic two-member swap | Confirmation preview, prorated adjustment support, full rollback on failure, audit trail |
| FR-P0-07 | Billing & Payments | Invoices, full/partial/advance payments, cash/UPI/bank, refunds, deposits, PDF receipts | `BigDecimal` precision, immutable ledger, idempotency keys, no duplicate invoices/payments |
| FR-P0-08 | Membership Cards | CR80 front/back card + QR code (ZXing) + PDF/PNG export + A4 bulk print | Opaque revocable QR token, backend verification, card revocation & reissuance |
| FR-P0-09 | Attendance | QR check-in/out, manual attendance, kiosk mode, cross-midnight, study duration | Rejects duplicate active sessions, rejects revoked/expired cards, separates assigned vs. physically occupied |
| FR-P0-10 | Notifications | Fee reminder schedule (-7,-3,-1,0,+1,+3,+7 days), templates, outbox, delivery logs | Cancels pending reminders on payment; no real external sends in dev/test |
| FR-P0-11 | Basic Analytics | Real DB-derived occupancy, collections, outstanding fees, upcoming renewals | Zero fabricated stats; date/branch/shift filters |
| FR-P0-12 | Security & Backups | OWASP protections, audit logs, automated PG backup & restore scripts | Verified restore script, CSRF/CORS/CSP headers, audit trail for sensitive actions |

### P1 — High-Value Operational Features
| Req ID | Module | Requirement |
| :--- | :--- | :--- |
| FR-P1-01 | Reservations & Waitlist | Advance bookings, temporary holds with auto-expiry, waiting list & conversion |
| FR-P1-02 | Expenses | Rent, electricity, internet, salaries, cleaning, maintenance, operating profit |
| FR-P1-03 | Member Portal | Self-service dashboard, seat locator, card/receipt download, renewal/seat-change/freeze requests |
| FR-P1-04 | Bulk Operations & Reports | CSV/Excel member import with preview, CSV/Excel/PDF exports, advanced analytics & heatmaps |
| FR-P1-05 | SaaS Administration | Tenant plans, feature limits, suspension, privileged support audit |

### P2 — Future / External Hardware & Gateway Integrations
| Req ID | Module | Requirement |
| :--- | :--- | :--- |
| FR-P2-01 | Notifications | WhatsApp Business API & SMS live provider adapters (behind provider abstraction) |
| FR-P2-02 | Payments | Live Razorpay/Stripe gateway adapter (sandbox-ready interface implemented in P0/P1) |
| FR-P2-03 | Hardware & Forecasting | RFID integration, offline kiosk sync, demand forecasting |

## 4. Non-Functional Requirements (NFR)
- **NFR-01 Performance:** Read API P95 < 300ms; Write API P95 < 500ms; 500-seat floor plan load < 2s; real-time SSE/WS update < 1s.
- **NFR-02 Reliability:** Zero overlapping active allocations; zero duplicate financial transactions; 99.9% availability target.
- **NFR-03 Security:** Argon2/BCrypt password hashing, HttpOnly cookies, tenant isolation, RFC 9457 Problem Details, no entity exposure.
- **NFR-04 Accessibility:** WCAG 2.2 AA target, keyboard-accessible floor plan alternative, semantic HTML, focus management.
- **NFR-05 Maintainability:** Modular monolith with clear package boundaries, Flyway migrations, OpenAPI 3.1 docs.

## 5. Development Roadmap
1. **Stage 1 (Foundation):** Docs, Architecture, DB Schema, Design System, Monorepo & Docker setup.
2. **Stage 2 (Core Platform):** Auth/Tenancy/Branches, Workspace Hierarchy, Floor Plan Editor.
3. **Stage 3 (Operations):** Live Floor Plan, Shifts & Allocation Engine, Members & Plans, Transfers/Swaps.
4. **Stage 4 (Finance & Identity):** Billing/Invoices/Payments/Expenses, QR Cards, Attendance, Notifications/Reminders.
5. **Stage 5 (P1 & SaaS):** Reservations/Waitlist, Member Portal, Analytics & Exports, SaaS Admin.
6. **Stage 6 (Verification & Release):** Comprehensive Testing, Security/Performance/Visual QA, CI/CD, Backup Drills, Documentation.

## 6. Definition of Ready (DoR) & Definition of Done (DoD)
- **DoR:** Requirement ID assigned, acceptance criteria defined, DB/API impact identified, security/tenancy constraints noted.
- **DoD:** Code implemented cleanly, DTOs & validation in place, backend/frontend tests written and passing, no lint/type errors, OpenAPI updated, committed & pushed to GitHub.
