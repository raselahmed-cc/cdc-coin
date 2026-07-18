#!/usr/bin/env bash
# Restores a Redis RDB snapshot produced by scripts/backup-redis.sh.
# DESTRUCTIVE: stops Redis, replaces its dump.rdb, and restarts it - Redis
# only loads the RDB file at startup, so a running instance can't be
# hot-restored. Any writes since the snapshot (beyond what AOF replays) are
# lost.
#
# Usage: ./scripts/restore-redis.sh backups/redis/redis_20260101T000000Z.rdb
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
COMPOSE_FILE="$ROOT_DIR/docker-compose.prod.yml"

BACKUP_FILE="${1:-}"
if [ -z "$BACKUP_FILE" ]; then
  echo "Usage: $0 <path-to-backup.rdb>" >&2
  exit 1
fi
if [ ! -f "$BACKUP_FILE" ]; then
  echo "Backup file not found: $BACKUP_FILE" >&2
  exit 1
fi

read -r -p "This will replace all data in Redis. Type 'restore' to confirm: " confirm
if [ "$confirm" != "restore" ]; then
  echo "Confirmation did not match. Aborting." >&2
  exit 1
fi

echo "Stopping redis..."
docker compose -f "$COMPOSE_FILE" stop redis

container_id="$(docker compose -f "$COMPOSE_FILE" ps -q redis)"
docker cp "$BACKUP_FILE" "$container_id:/data/dump.rdb"

echo "Starting redis..."
docker compose -f "$COMPOSE_FILE" start redis

echo "Restore complete."
