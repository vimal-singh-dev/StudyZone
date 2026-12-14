#!/usr/bin/env bash
set -euo pipefail
# StudyZone PostgreSQL restore script
if [ $# -lt 1 ]; then
  echo "Usage: $0 <backup_file.sql.gz>"
  exit 1
fi
BACKUP_FILE="$1"
if [ -f "${BACKUP_FILE}.sha256" ]; then
  sha256sum -c "${BACKUP_FILE}.sha256"
fi
gunzip -c "$BACKUP_FILE" | psql -h "${POSTGRES_HOST:-localhost}" -U "${POSTGRES_USER:-studyzone}" "${POSTGRES_DB:-studyzone}"
echo "Restore completed from: $BACKUP_FILE"
