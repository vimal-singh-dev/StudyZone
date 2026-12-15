# Deployment Guide — StudyZone Management System

## 1. Free-Tier Cloud Production Stack (Supabase + Render + Vercel)
Recommended zero-cost production architecture for initial library customers:

| Layer | Provider (Free Tier) | Config File |
| :--- | :--- | :--- |
| **PostgreSQL 16 Database** | **Supabase** (500 MB, `pgcrypto` + `btree_gist`) or **Neon** | `V1__init_schema.sql` (Flyway) |
| **Java 21 Spring Boot Backend** | **Render** (Free Docker Web Service, 512 MB RAM) | [`render.yaml`](../render.yaml), [`application-prod.yml`](../backend/src/main/resources/application-prod.yml) |
| **Next.js 15 Frontend** | **Vercel** (Free Hobby Plan, Global Edge CDN) | [`frontend/vercel.json`](../frontend/vercel.json) |

### Step 1: Database (Supabase)
1. Create a free project on [supabase.com](https://supabase.com).
2. Go to **Project Settings → Database → Connection String (Session Pooler / Direct)** and copy your PostgreSQL JDBC details:
   - `SPRING_DATASOURCE_URL`: `jdbc:postgresql://<host>:5432/postgres?sslmode=require`
   - `SPRING_DATASOURCE_USERNAME`: `postgres.<project-ref>` (for pooler) or `postgres`
   - `SPRING_DATASOURCE_PASSWORD`: `<your-db-password>`
3. Flyway automatically applies `V1__init_schema.sql` (`pgcrypto`, `btree_gist`, exclusion constraints) on first backend boot.

### Step 2: Backend (Render)
1. Sign in to [render.com](https://render.com) with GitHub and click **New → Blueprint** (select `StudyZone-Management-System`, which detects `render.yaml`).
2. Set the prompted environment variables:
   - `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD` (from Supabase)
   - `FRONTEND_URL`: `https://<your-vercel-app>.vercel.app`
3. Wait for `/actuator/health` to return `{"status":"UP"}`. Copy your Render URL (e.g. `https://studyzone-backend.onrender.com`).

### Step 3: Frontend (Vercel)
1. Sign in to [vercel.com](https://vercel.com) with GitHub and import `StudyZone-Management-System`.
2. Set **Root Directory** to `frontend`.
3. Add Environment Variable:
   - `NEXT_PUBLIC_API_URL` = `https://<your-render-service>.onrender.com/api/v1`
4. Deploy!

---

## 2. Local Development
```bash
# Backend (H2 PostgreSQL compatibility mode, no Docker required)
cd backend && ./mvnw spring-boot:run -Dspring-boot.run.profiles=local

# Frontend
cd frontend && npm install && npm run dev
```

## 3. Single-Server Docker Production Deployment
```bash
cp .env.example .env.production
# Set strong JWT_SECRET, POSTGRES_PASSWORD, REDIS_PASSWORD, COOKIE_SECURE=true, FRONTEND_URL
docker compose -f docker-compose.prod.yml --env-file .env.production up -d --build
```
