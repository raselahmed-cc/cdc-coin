#!/usr/bin/env bash
# Triggers a Redis BGSAVE and copies the resulting RDB snapshot out of the
# container to backups/redis/, timestamped, then prunes old snapshots.
# Redis is also running with --appendonly yes for continuous durability
# (see docker-compose.prod.yml) - this script is for point-in-time,
# off-host copies, not the primary durability mechanism.
#
# Usage: ./scripts/backup-redis.sh
# Env:   RETENTION_DAYS (default 14)
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
COMPOSE_FILE="$ROOT_DIR/docker-compose.prod.yml"
ENV_FILE="$ROOT_DIR/.env.production"
BACKUP_DIR="$ROOT_DIR/backups/redis"
RETENTION_DAYS="${RETENTION_DAYS:-14}"

if [ -f "$ENV_FILE" ]; then
  set -a
  # shellcheck disable=SC1090
  source "$ENV_FILE"
  set +a
fi

if [ -z "${REDIS_PASSWORD:-}" ]; then
  echo "REDIS_PASSWORD is not set (expected in .env.production)" >&2
  exit 1
fi

mkdir -p "$BACKUP_DIR"
timestamp="$(date -u +%Y%m%dT%H%M%SZ)"
out_file="$BACKUP_DIR/redis_${timestamp}.rdb"

echo "Triggering BGSAVE..."
docker compose -f "$COMPOSE_FILE" exec -T redis redis-cli -a "$REDIS_PASSWORD" --no-auth-warning BGSAVE

# BGSAVE is async - poll rdb_bgsave_in_progress until it flips back to 0.
for _ in $(seq 1 30); do
  in_progress=$(docker compose -f "$COMPOSE_FILE" exec -T redis redis-cli -a "$REDIS_PASSWORD" --no-auth-warning \
    info persistence | tr -d '\r' | awk -F: '/rdb_bgsave_in_progress/{print $2}')
  [ "$in_progress" = "0" ] && break
  sleep 1
done

container_id="$(docker compose -f "$COMPOSE_FILE" ps -q redis)"
docker cp "$container_id:/data/dump.rdb" "$out_file"
echo "Backup complete: $out_file ($(du -h "$out_file" | cut -f1))"

echo "Pruning backups older than ${RETENTION_DAYS} days..."
find "$BACKUP_DIR" -name '*.rdb' -type f -mtime "+${RETENTION_DAYS}" -print -delete

echo "Done. $(find "$BACKUP_DIR" -name '*.rdb' -type f | wc -l) backup(s) retained."
