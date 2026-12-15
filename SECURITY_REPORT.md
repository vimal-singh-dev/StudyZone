# StudyZone Management System — Security Report

## 1. Security Architecture Summary
- **Authentication:** Stateless short-lived JWT access tokens (`JwtService.java`, `JwtAuthenticationFilter.java`) paired with `HttpOnly` refresh cookies (`studyzone_refresh`) stored hashed/revocable in `refresh_tokens`.
- **Password Hashing:** `BCryptPasswordEncoder(12)` (`SecurityConfig.java`).
- **Tenant & Branch Isolation:** `TenantContext` is populated exclusively from validated JWT claims on the backend; every JPA repository query filters by `tenantId`.
- **Financial & QR Integrity:** `NUMERIC(12, 2)` precision, `Idempotency-Key` uniqueness (`uq_invoice_idempotency`, `uq_payment_idempotency`), and opaque revocable QR tokens (`membership_cards.qr_token`) without embedding raw PII inside QR payloads.

---

## 2. Audit Checks & Findings

### 2.1 Repository Secret Scan
- **Scope:** Full repository scan excluding `.git`, `node_modules`, `target`, `.next`.
- **Patterns Checked:** Private keys (`-----BEGIN ... PRIVATE KEY-----`), Google API keys (`AIza...`), Stripe live keys (`sk_live_...`), GitHub PATs (`ghp_...`).
- **Result:** **0 exposed secrets found.**

### 2.2 HTTP Security Headers (`SecurityConfig.java`)
- **Finding:** `SecurityConfig.java` previously omitted explicit HTTP security response headers.
- **Resolution:** Added `.headers(...)` enforcing `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and `Referrer-Policy: strict-origin-when-cross-origin`.

### 2.3 Dependency Vulnerability Scan (`npm audit` in `frontend/`)
- **Result:** `7 vulnerabilities (1 moderate, 3 high, 3 critical)` reported by `npm audit`:
  - `next <=16.3.0-preview.10` (running `15.5.12`) — advisory chain includes `postcss` and `sharp` transitive advisories.
  - `tinypool <=2.1.1` (dev/test runner dependency via `vitest`) — `fix available via npm audit fix --force` (breaking upgrade to `vitest@5.1.2`).
  - `zod <4.6.6` — `fix available via npm audit fix --force` (breaking upgrade to `zod@4.6.7`).
- **Disposition:** No breaking major upgrades were forced during freeze; upgrading `next`, `zod`, and `vitest` should be scheduled in the next maintenance release before wide SaaS multi-tenant onboarding.

### 2.4 Remaining Security Gaps
- **OWASP ZAP Dynamic Scan:** Not executed during audit (no local Docker daemon).
- **Email Verification & MFA:** Password recovery and auth endpoints exist, but mandatory email verification and TOTP MFA are not enforced by default.
- **Rate Limiting:** Production profile (`application-prod.yml`) disables Redis auto-configuration when Redis is not provisioned on Railway free tier, meaning distributed Redis rate limiting is inactive in single-instance free-tier deployments.
