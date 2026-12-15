# StudyZone Management System — Known Limitations & Release Exceptions

1. **Backend Test Coverage Below 85%/75% Target:**
   - Current JaCoCo coverage is **68.20% lines** (`1396/2047`) and **32.60% branches** (`134/411`) across 119 classes. Critical P0 happy-path integration tests pass, but additional branch/unit tests are needed to reach the 85%/75% quality gate.
2. **Testcontainers & Local Docker Verification Not Executed:**
   - Docker Desktop daemon (`dockerDesktopLinuxEngine`) was offline on the audit workstation; backend integration tests ran on H2 (`MODE=PostgreSQL`), while `V1__init_schema.sql` was verified separately on Railway PostgreSQL 18 and Supabase PostgreSQL 17.
3. **Load Testing, OWASP ZAP & Backup Restore Drill Pending:**
   - k6 load tests (`tests/performance/`), OWASP ZAP dynamic scans, and an isolated PostgreSQL backup-and-restore drill were not executed during this audit.
4. **Frontend `npm audit` Advisories (7 Total):**
   - `npm audit` reports 7 advisories (`1 moderate, 3 high, 3 critical`) across `next` (`15.5.12`), `postcss`, `sharp`, `tinypool` (`vitest` dev dependency), and `zod`. Non-breaking patch/major upgrades should be applied in the next maintenance cycle.
5. **External Notification & Payment Providers in Sandbox Mode:**
   - Email/SMS/WhatsApp providers and live payment gateway webhooks operate in sandbox/stub mode until client API credentials are provisioned.
6. **Single-Instance Free-Tier Redis Disabled:**
   - `application-prod.yml` disables Redis auto-configuration when deployed without Redis on Railway free tier, so distributed Redis rate limiting and pub/sub fan-out are inactive in that topology.
7. **Email Verification & MFA:**
   - Mandatory email verification on signup and TOTP MFA are not enforced by default.
