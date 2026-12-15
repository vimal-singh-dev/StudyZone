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

### 2.2 HTTP Security Headers & Swagger Hardening (`SecurityConfig.java`, `application-prod.yml`, `next.config.ts`)
- **Resolution:**
  - `SecurityConfig.java`: Added `.headers(...)` enforcing `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and `Referrer-Policy: strict-origin-when-cross-origin`.
  - `application-prod.yml`: Disabled `/v3/api-docs` and `/swagger-ui` by default in production (`SWAGGER_ENABLED:false`).
  - `frontend/next.config.ts`: Disabled `X-Powered-By` header (`poweredByHeader: false`) and added security response headers on all frontend routes.

### 2.3 Dependency Vulnerability Scan (`npm audit` in `frontend/`)
- **Result:** `npm audit fix` upgraded `next` to `15.5.29` and patched `sharp`, leaving `6 vulnerabilities (2 moderate, 2 high, 2 critical)` that require breaking major upgrades:
  - `next` -> `16.5.1` (breaking)
  - `vitest` / `@vitest/mocker` / `tinypool` (dev/test runner) -> `vitest@5.1.2` (breaking)
  - `zod` -> `4.6.7` (breaking)
- **Disposition:** No breaking major upgrades were forced during freeze; upgrading `next`, `zod`, and `vitest` should be scheduled in the next maintenance release before wide SaaS multi-tenant onboarding.

### 2.4 Remaining Security Gaps
- **OWASP ZAP Dynamic Scan:** Not executed during audit (no local Docker daemon).
- **Email Verification & MFA:** Password recovery and auth endpoints exist, but mandatory email verification and TOTP MFA are not enforced by default.
- **Rate Limiting:** Production profile (`application-prod.yml`) disables Redis auto-configuration when Redis is not provisioned on Railway free tier, meaning distributed Redis rate limiting is inactive in single-instance free-tier deployments.
