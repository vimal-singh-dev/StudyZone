# Security Policy — StudyZone Management System

## Threat Model & Controls (STRIDE Summary)
- **Spoofing / Auth Bypass:** BCrypt (cost 12), HMAC-SHA256 JWT in `HttpOnly`, `SameSite=Lax` cookies, server-side `user_sessions` revocation, 5-attempt brute-force lockout.
- **Tampering / Financial Integrity:** `BigDecimal` (`NUMERIC(12,2)`), idempotency keys on `/invoices` and `/payments`, immutable `financial_ledger` entries, compensating refunds.
- **Information Disclosure / Cross-Tenant Leakage:** Every business table has `tenant_id`; every repository query scopes by `TenantContext.tenantId()`. Verified in `AuthAndTenancyIntegrationTest`.
- **QR Token Abuse:** Membership cards encode opaque random tokens (`SZCARD:...`), stored as SHA-256 hashes; revoked or expired cards are rejected at `/attendance/scan-qr`.
- **Denial of Service:** PostgreSQL `EXCLUDE USING gist` prevents concurrent double-booking; Nginx limits request body size to 10MB and sets security headers.

## Reporting a Vulnerability
Report security issues privately to `security@studyzone.local`. Do not open public GitHub issues for sensitive vulnerabilities.
