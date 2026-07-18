#!/usr/bin/env bash
# Dumps the Postgres database from the running docker-compose.prod.yml
# stack to backups/postgres/, gzip-compressed and timestamped, then prunes
# backups older than RETENTION_DAYS.
#
# Usage: ./scripts/backup-postgres.sh
# Env:   POSTGRES_USER, POSTGRES_DB (read from .env.production if present),
#        RETENTION_DAYS (default 14)
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
COMPOSE_FILE="$ROOT_DIR/docker-compose.prod.yml"
ENV_FILE="$ROOT_DIR/.env.production"
BACKUP_DIR="$ROOT_DIR/backups/postgres"
RETENTION_DAYS="${RETENTION_DAYS:-14}"

if [ -f "$ENV_FILE" ]; then
  set -a
  # shellcheck disable=SC1090
  source "$ENV_FILE"
  set +a
fi

POSTGRES_USER="${POSTGRES_USER:-cdc}"
POSTGRES_DB="${POSTGRES_DB:-cdc_platform}"

mkdir -p "$BACKUP_DIR"
timestamp="$(date -u +%Y%m%dT%H%M%SZ)"
out_file="$BACKUP_DIR/${POSTGRES_DB}_${timestamp}.sql.gz"
tmp_file="${out_file}.tmp"

echo "Backing up Postgres database '$POSTGRES_DB' to $out_file"

if ! docker compose -f "$COMPOSE_FILE" exec -T postgres \
  pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --no-owner --clean --if-exists \
  | gzip > "$tmp_file"; then
  echo "pg_dump failed - removing partial file" >&2
  rm -f "$tmp_file"
  exit 1
fi

mv "$tmp_file" "$out_file"
echo "Backup complete: $out_file ($(du -h "$out_file" | cut -f1))"

echo "Pruning backups older than ${RETENTION_DAYS} days..."
find "$BACKUP_DIR" -name '*.sql.gz' -type f -mtime "+${RETENTION_DAYS}" -print -delete

echo "Done. $(find "$BACKUP_DIR" -name '*.sql.gz' -type f | wc -l) backup(s) retained."
