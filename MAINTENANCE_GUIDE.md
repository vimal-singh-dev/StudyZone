# StudyZone Management System — Maintenance Guide

## 1. Routine Maintenance Schedule
- **Weekly:** Review Railway backend logs, Vercel error logs, and `npm audit` / Maven dependency advisories.
- **Monthly:** Verify automated PostgreSQL backups and run an isolated restore test (`scripts/restore.sh`).
- **Quarterly:** Update Node.js/npm packages (`next`, `zod`, `vitest`) and Spring Boot patch versions, followed by full CI verification (`mvnw verify`, `npm test`, `npm run build`).

---

## 2. Database & Migration Rules
- Never edit `V1__init_schema.sql` once applied to production; add incremental migrations (`V2__...sql`, `V3__...sql`).
- Test every new migration against both an empty PostgreSQL database and a copy of representative data before deployment.

---

## 3. Environment & Secret Rotation
- Rotate `JWT_SECRET` (minimum 32-byte random secret) periodically or immediately after any suspected exposure.
- Keep `SPRING_PROFILES_ACTIVE=prod` in production so test/demo credentials and H2 consoles remain disabled.
