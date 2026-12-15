# StudyZone Management System — Third-Party Notices & Open-Source Inventory

StudyZone Management System is licensed under the MIT License (`LICENSE`). It incorporates open-source libraries under their respective licenses:

## Backend (`backend/pom.xml`)
- **Spring Boot 3.4.3 / Spring Security / Spring Data JPA** — Apache License 2.0
- **Hibernate ORM** — LGPL 2.1
- **Flyway** — Apache License 2.0
- **PostgreSQL JDBC Driver** — BSD-2-Clause
- **ZXing (QR Code Generation)** — Apache License 2.0
- **Apache PDFBox** — Apache License 2.0
- **SpringDoc OpenAPI** — Apache License 2.0
- **JUnit 5 / JaCoCo 0.8.12 / H2 (Test Scope)** — EPL 2.0

## Frontend (`frontend/package.json`)
- **Next.js 15.5.12 / React / TypeScript** — MIT / Apache 2.0
- **Tailwind CSS / Radix UI / Lucide React / Zustand / TanStack Query / React Hook Form / Zod** — MIT
- **React Konva / Konva** — MIT
- **Recharts** — MIT
- **Vitest 3.2.7 (Dev/Test)** — MIT

*Note: Full transitive SBOM generation (CycloneDX/Syft) is recommended in CI before commercial enterprise distribution.*
