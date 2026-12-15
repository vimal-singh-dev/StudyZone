# StudyZone Management System — Rollback Guide

## 1. Frontend Rollback (Vercel)
1. Open the Vercel project dashboard (`studyzone-management-system`).
2. Navigate to **Deployments**.
3. Locate the last verified working production deployment.
4. Click **... -> Instant Rollback** (or **Promote to Production**).
5. Verify `https://studyzone-management-system.vercel.app/` and `/login` load without console/network errors.

---

## 2. Backend Rollback (Railway)
1. Open the Railway service (`studyzone-backend`).
2. Go to **Deployments**.
3. Select the previous healthy deployment and click **Redeploy** / **Rollback**.
4. Confirm `GET https://<backend-host>/actuator/health` returns `{"status":"UP"}`.

---

## 3. Git Code Rollback
```powershell
git log --oneline -n 5
git revert <bad_commit_sha>
git push origin main
```
*(Avoid `git push --force` on protected `main`.)*

---

## 4. Database Rollback Precautions
- **Rule:** Never run `DROP TABLE` or destructive `DOWN` migrations on live financial or allocation tables.
- If a schema migration introduces a regression:
  1. Restore from the pre-release `pg_dump` snapshot into a fresh database (see [docs/BACKUP_RESTORE_GUIDE.md](docs/BACKUP_RESTORE_GUIDE.md)).
  2. Switch `SPRING_DATASOURCE_URL` to the restored database or apply a forward-fix Flyway migration (`V2__...sql`).
