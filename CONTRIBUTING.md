# Contributing to StudyZone Management System

## Development Workflow
1. Create a feature branch from `main`.
2. Backend changes (`backend/`): run `./mvnw test` (Java 21 LTS).
3. Frontend changes (`frontend/`): run `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build`.
4. Never commit `.env` files, real customer data, or secrets.
5. All database changes must be added as sequential Flyway migrations under `backend/src/main/resources/db/migration/`.
