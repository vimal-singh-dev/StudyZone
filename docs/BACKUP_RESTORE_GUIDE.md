# Backup & Disaster Recovery Guide

## Objectives
- **RTO (Recovery Time Objective):** 2 hours
- **RPO (Recovery Point Objective):** 15 minutes (when continuous WAL archiving is enabled)

## Automated Backup
Run `scripts/backup-db.sh` via cron (e.g. every 6 hours) to create a gzipped `pg_dump` with a SHA-256 checksum:
```bash
./scripts/backup-db.sh
```

## Restoration & Verification Drill
```bash
./scripts/restore-db.sh ./backups/studyzone_YYYYMMDDTHHMMSSZ.sql.gz
```
A backup must not be considered valid until restoration has been tested against a clean PostgreSQL instance.
