# Phase 0: Market Research & Feasibility Assessment

> **Epistemic Hygiene Note:** This document explicitly distinguishes **Observed/Verified Market Context** (common documented operational characteristics of private study rooms/reading centres in India and similar markets) from **Product & Financial Assumptions** made for StudyZone V2.0.0 planning.

## 1. Product Vision
StudyZone is a calm, fast, visual-first study space management platform built specifically for private study libraries, reading rooms, competitive exam preparation centres, and shared study spaces. It replaces paper registers, disconnected spreadsheets, and generic library/coworking tools with an interactive floor plan, shift-aware seat allocation engine, accurate financial ledger, automated fee reminders, and QR-verified attendance.

## 2. Target Customer Profiles

| Segment | Typical Capacity | Operational Characteristics | Primary Pain Points |
| :--- | :--- | :--- | :--- |
| **Small Private Study Libraries** | 30–100 seats, 1 branch | Owner-operated or 1 receptionist; 2–3 shifts (Morning/Evening/Full-day) | Paper registers, forgotten fee renewals, double-booked shift seats |
| **Competitive Exam Prep Libraries** | 80–300 seats, 1–2 branches | High demand for fixed cabins, AC/non-AC tiers, locker add-ons, strict attendance | Seat hoarding, manual fee follow-up, lack of shift utilization visibility |
| **Medium Reading Centres** | 150–500 seats, 1–3 branches | Dedicated manager + receptionists + accountant | Cash/UPI reconciliation errors, slow check-in queues, card forgery/sharing |
| **Multi-Branch Study Businesses** | 300–2,000+ seats, 3–15 branches | Centralized owner oversight, branch-level managers | Zero consolidated revenue/occupancy view, inconsistent pricing/policies |
| **Coworking & Shared Study Spaces** | 50–250 seats | Mix of hourly/daily walk-ins and monthly fixed desks | Complex hourly + monthly billing, reservation conflicts |

## 3. Customer Problems, Manual Workflows & Bottlenecks

### Existing Manual Workflows (Observed Industry Pattern)
1. **Seating Maps on Paper/Excel/Whiteboards:** Staff draw grids in notebooks or Excel sheets and erase/overwrite names when students leave or switch shifts.
2. **WhatsApp/Notebook Fee Tracking:** Due dates are tracked in diaries; reminders are sent manually one by one, leading to revenue leakage (3–10% estimated uncollected/late renewals — *Assumption*).
3. **Receipt Books & Cash Registers:** Handwritten receipts make monthly profit/expense reconciliation error-prone and vulnerable to staff pilferage.
4. **Manual ID Cards:** Laminated cards without cryptographic/opaque QR verification allow expired members to continue using seats.

### Operational Bottlenecks
- **Shift Overlap Errors:** Assigning a full-day member to a seat already occupied in the evening shift.
- **Slow Reception Operations:** Looking up a student's balance or seat in a register takes 1–3 minutes during peak morning rush.
- **No Seat-Level Economics:** Owners do not know which rooms, shifts, or seat tiers (AC cabin vs. open desk) generate the highest yield.

## 4. Competitor Landscape

| Category | Examples / Types | Strengths | Gaps for StudyZone |
| :--- | :--- | :--- | :--- |
| **Generic Spreadsheets (Excel/Google Sheets)** | Custom sheets | Free, flexible | No visual floor plan, no overlap constraints, no QR cards, no reminders |
| **Traditional Library Software (e.g., Koha, LibraryOS)** | Book-centric systems | Catalog/circulation | Built for books, not shift-based seat grids or study room memberships |
| **Coworking Software (e.g., Nexudus, Optix)** | Enterprise coworking | Hot-desking, meeting rooms | Expensive (USD pricing), bloated for Indian study libraries, weak shift-sharing |
| **Local Study Library Apps** | Basic mobile CRUD apps | Low cost, simple forms | Lack interactive drag-and-drop floor plan, lack DB-level exclusion constraints, poor accounting ledger |

## 5. Business Model & Cost Assumptions

### Expected Pricing (Assumptions — INR / Month per Branch)
- **Starter (up to 75 seats):** ₹999 / month
- **Growth (up to 250 seats):** ₹1,999 / month
- **Multi-Branch Pro (unlimited seats, multi-branch):** ₹3,499 / month + ₹999 per additional branch

### Infrastructure Cost Assumptions (Monthly, Single-Server VPS Default)
- **Compute (4 vCPU, 8 GB RAM VPS):** ~₹2,500–₹4,000 / month (hosts Nginx, Next.js, Spring Boot, PostgreSQL, Redis, Prometheus/Grafana for initial 50–100 tenants).
- **S3-Compatible Object Storage (Backups + Photos/PDFs):** ~₹400–₹1,000 / month.
- **Transactional Email (SES/Postmark):** ~₹0–₹500 / month.
- **Total Base Operating Cost:** ~₹3,500–₹5,500 / month — easily sustainable with 4–6 paying tenants.

## 6. Feasibility Assessment

### Technical Feasibility: **HIGH**
- **Modular Monolith (Java 21 + Spring Boot 3 + PostgreSQL 16):** Proven, strongly typed, low operational overhead compared to microservices.
- **Overlap Prevention:** PostgreSQL `btree_gist` + `EXCLUDE USING gist` on `tstzrange` guarantees zero overlapping seat allocations at the database layer.
- **Visual Floor Plan:** React Konva (HTML5 Canvas) renders 500+ interactive seat nodes at 60fps cleanly without DOM bloat.
- **Cards & QR:** ZXing + Apache PDFBox run in-process with zero external API dependencies.

### Operational Feasibility: **HIGH**
- Single-command Docker Compose deployment keeps DevOps complexity low.
- PWA support allows receptionists to use tablets/phones for QR scanning without native app store friction.
- Offline-tolerant manual fallback ensures reception never halts if internet blips.

### Adoption Barriers & Mitigations
- **Barrier:** Staff accustomed to paper registers may resist complex UI.  
  **Mitigation:** Keyboard-first fast lookup, 15-second seat assignment, minimalist uncluttered UI.
- **Barrier:** Data migration from Excel.  
  **Mitigation:** CSV/Excel bulk import with validation preview.
- **Barrier:** Trust in financial numbers.  
  **Mitigation:** Immutable append-only financial ledger with compensating refunds/adjustments.

## 7. Initial Risk Register

| Risk ID | Risk Description | Likelihood | Impact | Mitigation |
| :--- | :--- | :--- | :--- | :--- |
| R-001 | Concurrent seat double-booking under race condition | Medium | Critical | PostgreSQL `EXCLUDE USING gist` constraint + atomic `@Transactional` service |
| R-002 | Cross-tenant data leakage in multi-tenant queries | Low | Critical | Mandatory `tenant_id` scoping on all repositories, JWT/session claims, integration tests |
| R-003 | Financial ledger discrepancy from partial/refund edits | Medium | High | Immutable ledger entries, `BigDecimal` arithmetic, idempotency keys |
| R-004 | Large floor plan (500+ seats) canvas lag on low-end PCs | Medium | Medium | Konva layer caching, static background layer vs. dynamic seat layer |
| R-005 | Docker daemon unavailable in local dev/CI | Medium | Medium | Support native Java 21 + Node 24 + local Postgres/Redis alongside Docker Compose |
