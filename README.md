<div align="center">

# StudyZone Management System

**Visual Seat Management · Shift-Aware Allocations · QR Attendance · Financial Ledger**

*Purpose-built operations platform for private study libraries, quiet reading rooms, competitive exam preparation centres, and shared study spaces.*

[![CI](https://github.com/vimal-singh-dev/StudyZone/actions/workflows/ci.yml/badge.svg)](https://github.com/vimal-singh-dev/StudyZone/actions/workflows/ci.yml)
![Java](https://img.shields.io/badge/Java-21%20LTS-0b2cb1)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.4.3-1951fc)
![Next.js](https://img.shields.io/badge/Next.js-15-03195b)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-3781fc)

</div>

---

## Why StudyZone Management System?

Private study libraries and reading rooms run on **seats, shifts, silence, and timely renewals** — not book lending. **StudyZone Management System** is a standalone modular monolith engineered specifically for study room operations:

- **Interactive Floor Plan Designer (React Konva):** Drag-and-drop room builder with 18 study-room elements (individual desks, private cabins, group pods, computer labs, shared tables, accessible desks, lockers, charging sockets, AC units, fans, walls, doors, windows, partitions, aisles, reception desks, and emergency exits), snap-to-grid, alignment tools, resize/rotate handles, bulk seat numbering, draft/publish versioning, and PNG export.
- **Live Actual Seat Arrangement:** View the exact room layout published by the branch manager with live seat status (`Available`, `Assigned`, `Maintenance`). Click any seat to **Register & Assign** a new student, **Assign** an existing member, **Transfer** seats, **Change Membership Plan**, or **Release** a seat.
- **Shift-Aware Allocation Engine:** Share a single desk across non-overlapping shifts (Morning, Afternoon, Evening, Night / cross-midnight) enforced at the database level via PostgreSQL `btree_gist` exclusion constraints (`EXCLUDE USING gist`).
- **Member Directory & Lifecycle:** Configurable student profiles, duplicate mobile detection, membership plans (Hourly, Daily, Weekly, Monthly, Quarterly, Annual) with inline plan editing and historical price snapshots.
- **Billing, Payments & Expenses:** Idempotent invoices, partial/full/advance payments (Cash, UPI, Bank Transfer), immutable `financial_ledger`, compensating refunds, Apache PDFBox receipts, and branch operating expense tracking (Rent, Electricity, Internet, Salaries, Maintenance).
- **CR80 QR Membership Cards & Attendance:** Opaque revocable QR tokens (ZXing) rendered onto CR80 PDF cards (PDFBox) for fast Reception Kiosk check-in/out, study duration logging, and duplicate-session prevention.
- **Dual Visual Themes:**
  - **Light Mode:** Royal-to-Ice Blue Liquid Glass UI (`#03195b` → `#cbe9fd`) with frosted translucent surfaces and an interactive Three.js 3D hero.
  - **Night Mode:** Low-glare Cyber-Minimalism Dark Luminous Glassmorphism (`#05070E`–`#090D1A`, `#00D4FF` cyan, `#6366F1`–`#9333EA` accents).

---

## System Architecture

```text
StudyZone Management System/
├── backend/                 # Java 21 LTS + Spring Boot 3.4 Modular Monolith
│   ├── modules/
│   │   ├── identity/        # JWT + HttpOnly cookies, BCrypt, brute-force lockout, RBAC
│   │   ├── tenancy/         # Multi-tenant isolation & workspace settings
│   │   ├── branches/        # Multi-branch management & operating hours
│   │   ├── workspace/       # Buildings, Floors, Reading Rooms
│   │   ├── floorplans/      # Versioned floor plan geometry & seat sync
│   │   ├── seating/         # Persistent seats & physical maintenance status
│   │   ├── scheduling/      # Shifts, allocations, transfers, atomic swaps, live floor
│   │   ├── members/         # Student/member directory & duplicate checks
│   │   ├── memberships/     # Plans, subscriptions, freeze/reactivate, plan changes
│   │   ├── billing/         # Invoices, financial ledger, PDF receipts
│   │   ├── payments/        # Idempotent payments & refunds
│   │   ├── expenses/        # Branch operating expenses
│   │   ├── cards/           # ZXing QR tokens & PDFBox CR80 membership cards
│   │   ├── attendance/      # QR/manual check-in/out & duration tracking
│   │   ├── notifications/   # Fee reminders & delivery logs
│   │   ├── reservations/    # Advance holds & waitlist
│   │   ├── analytics/       # Real SQL KPIs, occupancy & CSV export
│   │   ├── audit/           # Security & operational audit logs
│   │   └── admin/           # Super-admin tenant governance
│   └── db/migration/        # Flyway PostgreSQL 16 migrations (btree_gist)
├── frontend/                # Next.js 15 + React 19 + TypeScript + Tailwind + PWA
├── infrastructure/          # Nginx, Prometheus, Grafana configs
├── scripts/                 # PostgreSQL backup & restore scripts
├── tests/                   # E2E, performance & security test suites
└── docs/                    # Architecture, DB Design, Design System, Manuals
```

---

## Quick Start

### Option A: Local Development (No Docker Required — H2 PostgreSQL Mode)
1. **Start Backend** (`backend/`):
   ```powershell
   .\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=local"
   ```
2. **Start Frontend** (`frontend/`):
   ```powershell
   npm install
   npm run dev
   ```
3. Open **http://localhost:3000**, click **Get started** to create your study library workspace, design your room in **Floor Editor**, publish seats, and manage your reading room live.

### Option B: Full Stack with PostgreSQL 16, Redis 7 & MinIO (Docker Compose)
```bash
cp .env.example .env
docker compose up -d postgres redis minio
cd backend && ./mvnw spring-boot:run
cd frontend && npm install && npm run dev
```

- **Web App:** `http://localhost:3000`
- **Swagger / OpenAPI:** `http://localhost:8080/swagger-ui.html`
- **Health & Metrics:** `http://localhost:8080/actuator/health` · `/actuator/prometheus`

---

## Documentation
- [Frozen Specification](SPECIFICATION.md)
- [Architecture & ADRs](docs/PHASE_2_ARCHITECTURE.md) · [Architecture Decisions](ARCHITECTURE_DECISIONS.md)
- [Database Design](docs/DATABASE_DESIGN.md)
- [Design System](docs/DESIGN_SYSTEM.md)
- [User Manual](docs/USER_MANUAL.md)
- [Deployment Guide](docs/DEPLOYMENT_GUIDE.md) · [Backup & Restore Guide](docs/BACKUP_RESTORE_GUIDE.md)
- [Security Policy](SECURITY.md) · [Test Report](docs/TEST_REPORT.md)
