#!/usr/bin/env bash
# Restores a Postgres backup produced by scripts/backup-postgres.sh into the
# running docker-compose.prod.yml stack. DESTRUCTIVE: the dump was taken
# with --clean --if-exists, so existing objects it covers are dropped first.
#
# Usage: ./scripts/restore-postgres.sh backups/postgres/cdc_platform_20260101T000000Z.sql.gz
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
COMPOSE_FILE="$ROOT_DIR/docker-compose.prod.yml"
ENV_FILE="$ROOT_DIR/.env.production"

BACKUP_FILE="${1:-}"
if [ -z "$BACKUP_FILE" ]; then
  echo "Usage: $0 <path-to-backup.sql.gz>" >&2
  exit 1
fi
if [ ! -f "$BACKUP_FILE" ]; then
  echo "Backup file not found: $BACKUP_FILE" >&2
  exit 1
fi

if [ -f "$ENV_FILE" ]; then
  set -a
  # shellcheck disable=SC1090
  source "$ENV_FILE"
  set +a
fi

POSTGRES_USER="${POSTGRES_USER:-cdc}"
POSTGRES_DB="${POSTGRES_DB:-cdc_platform}"

read -r -p "This will overwrite data in '$POSTGRES_DB'. Type the database name to confirm: " confirm
if [ "$confirm" != "$POSTGRES_DB" ]; then
  echo "Confirmation did not match. Aborting." >&2
  exit 1
fi

echo "Restoring $BACKUP_FILE into '$POSTGRES_DB'..."
gunzip -c "$BACKUP_FILE" | docker compose -f "$COMPOSE_FILE" exec -T postgres \
  psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"

echo "Restore complete. Consider running: docker compose -f docker-compose.prod.yml restart api"
