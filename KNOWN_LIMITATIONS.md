# StudyZone Management System — Known Limitations & Release Exceptions

1. **Backend Branch Coverage Below 75% Target:**
   - Current JaCoCo coverage is **85.49% lines** (`1750/2047` — meets 85% target) and **48.66% branches** (`200/411`) across 119 classes. Additional negative/edge-case branch tests are needed to reach 75% branch coverage.
2. **Testcontainers & Local Docker Verification Not Executed:**
   - Docker Desktop daemon (`dockerDesktopLinuxEngine`) was offline on the audit workstation; backend integration tests ran on H2 (`MODE=PostgreSQL`), while `V1__init_schema.sql` was verified separately on Railway PostgreSQL 18 and Supabase PostgreSQL 17.
3. **Load Testing, OWASP ZAP & Backup Restore Drill Pending:**
   - k6 load tests (`tests/performance/`), OWASP ZAP dynamic scans, and an isolated PostgreSQL backup-and-restore drill were not executed during this audit.
4. **Frontend `npm audit` Advisories (6 Breaking-Upgrade Advisories Remaining):**
   - After `npm audit fix` (upgrading `next` to `15.5.29` and patching `sharp`), `npm audit` reports 6 remaining advisories (`2 moderate, 2 high, 2 critical`) across `next` (requires v16), `tinypool`/`@vitest/mocker` (dev-only, requires Vitest 5), and `zod` (requires v4).
5. **External Notification & Payment Providers in Sandbox Mode:**
   - Email/SMS/WhatsApp providers and live payment gateway webhooks operate in sandbox/stub mode until client API credentials are provisioned.
6. **Single-Instance Free-Tier Redis Disabled:**
   - `application-prod.yml` disables Redis auto-configuration when deployed without Redis on Railway free tier, so distributed Redis rate limiting and pub/sub fan-out are inactive in that topology.
7. **Email Verification & MFA:**
   - Mandatory email verification on signup and TOTP MFA are not enforced by default.
