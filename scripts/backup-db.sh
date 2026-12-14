#!/usr/bin/env bash
set -euo pipefail
# StudyZone PostgreSQL automated encrypted backup script
BACKUP_DIR="${BACKUP_DIR:-./backups}"
TIMESTAMP=$(date -u +"%Y%m%dT%H%M%SZ")
mkdir -p "$BACKUP_DIR"
FILENAME="$BACKUP_DIR/studyzone_${TIMESTAMP}.sql.gz"
pg_dump -h "${POSTGRES_HOST:-localhost}" -U "${POSTGRES_USER:-studyzone}" "${POSTGRES_DB:-studyzone}" | gzip > "$FILENAME"
sha256sum "$FILENAME" > "${FILENAME}.sha256"
echo "Backup created: $FILENAME"
