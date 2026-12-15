# StudyZone Management System — Monitoring Guide

## 1. Health & Telemetry Endpoints
- **Liveness / Readiness:** `GET /actuator/health`
- **Prometheus Metrics:** `GET /actuator/prometheus` (available when Actuator/Prometheus is enabled; configured in `infrastructure/prometheus.yml`).
- **Dashboards:** Grafana provisioning templates under `infrastructure/` for Docker Compose deployments.

---

## 2. Key Operational Signals to Monitor
| Signal | Target / Threshold | Where to Check |
| :--- | :--- | :--- |
| **Backend Health** | `status: UP` (HTTP 200) | `/actuator/health` / Railway Deployments |
| **HTTP 5xx Rate** | `< 0.5%` | Railway Logs / Prometheus `http_server_requests_seconds_count` |
| **Database Connections** | `< 80%` of HikariCP pool | `hikaricp_connections_active` / Railway Postgres Metrics |
| **JVM Heap Usage** | `< 85%` sustained | `jvm_memory_used_bytes` / Railway Metrics |
| **Frontend Availability** | HTTP 200 on `/` & `/login` | Vercel Analytics / Uptime monitor |

---

## 3. Privacy-Safe Logging Rules
- Never log raw passwords, JWT bearer tokens, `studyzone_refresh` cookies, or full member PII in structured logs.
- Use `X-Correlation-Id` headers to trace failing requests across frontend and backend without exposing sensitive payloads.
