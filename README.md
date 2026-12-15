# StudyZone Management System

**Standalone Study Space Management System** for private study libraries, reading rooms, examination preparation centres, and shared study spaces.

## Architecture
- **Backend:** Java 21 LTS, Spring Boot 3.4, Spring Security, Spring Data JPA, Flyway, PostgreSQL 16 (`btree_gist` exclusion constraints), Redis 7, ZXing, Apache PDFBox, OpenAPI 3.1, Actuator/Prometheus.
- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Radix UI / shadcn-style primitives, React Konva (Visual Floor Plan), Zustand, TanStack Query, React Hook Form + Zod, Recharts, Lucide Icons, PWA.
- **Infrastructure:** Docker, Docker Compose, Nginx, MinIO (S3-compatible), Prometheus, Grafana, GitHub Actions.

## Monorepo Structure
```text
studyzone/
  backend/           # Java 21 Spring Boot modular monolith
  frontend/          # Next.js TypeScript PWA + React Konva floor plan
  infrastructure/    # Nginx, Postgres, Redis, Prometheus, Grafana configs
  tests/             # E2E, performance (k6), and security test suites
  scripts/           # Backup, restore, and deployment scripts
  docs/              # PRD, SRS, Architecture, DB Design, Design System, Manuals
  .github/workflows/ # CI/CD pipelines
```

## Quick Start (Local Development)

### Prerequisites
- Java 21 LTS
- Node.js 20+ & npm
- Docker & Docker Compose (for PostgreSQL 16, Redis 7, MinIO)

### 1. Start Infrastructure
```bash
cp .env.example .env
docker compose up -d postgres redis minio
```

### 2. Run Backend
```bash
cd backend
./mvnw spring-boot:run
```
API & Swagger UI: `http://localhost:8080/swagger-ui.html`  
Health Check: `http://localhost:8080/actuator/health`

### 3. Run Frontend
```bash
cd frontend
npm install
npm run dev
```
Web App: `http://localhost:3000`

## Documentation
- [Frozen Specification](SPECIFICATION.md)
- [Phase 0: Market Research](docs/PHASE_0_MARKET_RESEARCH.md)
- [Phase 1: Requirements & Planning](docs/PHASE_1_REQUIREMENTS_AND_PLANNING.md)
- [Phase 2: Architecture](docs/PHASE_2_ARCHITECTURE.md)
- [Architecture Decisions](ARCHITECTURE_DECISIONS.md)
- [Database Design](docs/DATABASE_DESIGN.md)
- [Design System](docs/DESIGN_SYSTEM.md)
