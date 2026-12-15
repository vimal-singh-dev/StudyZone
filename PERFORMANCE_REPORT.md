# StudyZone Management System — Performance Report

## 1. Measured Frontend Build & Bundle Sizes (`next build` 15.5.12)
Measured on Windows 11 (`Node v24.16.0`, `npm 11.6.2`) after final audit edits:

| Route | Route Size | First Load JS |
| :--- | :--- | :--- |
| `/` (Landing) | `5.84 kB` | `111 kB` |
| `/login` | `2.21 kB` | `108 kB` |
| `/register` | `2.38 kB` | `108 kB` |
| `/dashboard` (Overview) | `5.64 kB` | `111 kB` |
| `/dashboard/floor-plan` | `7.00 kB` | `116 kB` |
| `/dashboard/editor` | `6.92 kB` | `119 kB` |
| `/dashboard/analytics` (Recharts) | `111 kB` | `217 kB` |
| `/dashboard/members` | `4.29 kB` | `113 kB` |
| `/dashboard/billing` | `6.59 kB` | `112 kB` |
| `/dashboard/attendance` | `6.27 kB` | `112 kB` |
| `/dashboard/plans` | `6.83 kB` | `112 kB` |
| `/reception` | `1.79 kB` | `107 kB` |
| `/portal` | `1.31 kB` | `107 kB` |
| **Shared First Load JS** | — | **`102 kB`** |

- All 22 routes pre-rendered cleanly (`Compiled successfully in 7.2s`).

---

## 2. Backend Build & Startup Timing
- `.\mvnw.cmd verify -B` (Java `21.0.13.1`, Spring Boot `3.4.3`, 76 main Java classes, 24 JPA repositories):
  - Full test + JaCoCo + repackage duration: **53.294s**
  - Spring Boot test context startup: **~3.34s** (`StudyZoneApplicationTests`)

---

## 3. Load, Stress & Soak Testing Status
- **k6 Load Test Suite (`tests/performance/`):** Scripts are present in the repository, but **live 1,000-VU load/stress/soak benchmarks were NOT executed** during this audit because Docker Desktop was offline locally and intensive load testing against live free-tier Vercel/Railway instances is prohibited.
- **Engineering Targets (Unverified Under Synthetic Load):** Read P95 < 300ms, Write P95 < 500ms, 500-seat floor plan < 2s. These remain **targets**, not measured results, until executed against an isolated staging environment.
