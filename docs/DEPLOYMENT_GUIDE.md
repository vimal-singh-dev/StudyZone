# Deployment Guide — StudyZone Management System

## 1. Local Development
```bash
cp .env.example .env
docker compose up -d postgres redis minio
cd backend && ./mvnw spring-boot:run
cd frontend && npm install && npm run dev
```

## 2. Single-Server Production Docker Deployment
1. Provision a Linux VPS (4 vCPU, 8 GB RAM recommended).
2. Configure DNS A record pointing to the server IP and provision TLS certificates (Let's Encrypt / Certbot) for Nginx.
3. Copy `.env.example` to `.env.production` and set strong random `JWT_SECRET`, `POSTGRES_PASSWORD`, `REDIS_PASSWORD`, `COOKIE_SECURE=true`, and `FRONTEND_URL=https://your-domain.com`.
4. Start the stack:
```bash
docker compose -f docker-compose.prod.yml --env-file .env.production up -d --build
```
5. Verify `/actuator/health` returns `UP` and Flyway migrations applied cleanly.
6. Note: Database (`postgres`), cache (`redis`), and monitoring (`prometheus`, `grafana`) are bound to the `internal` Docker network only and are not exposed publicly.
