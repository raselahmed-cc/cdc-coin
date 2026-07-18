# Production Deployment Guide

This covers deploying CDC Platform with `docker-compose.prod.yml`: three
application services behind Nginx, Postgres, Redis, and a Prometheus +
Grafana + Loki monitoring stack.

Related documents: [ARCHITECTURE.md](ARCHITECTURE.md) for the system
design this deploys, [OPERATIONS.md](OPERATIONS.md) for day-to-day running
once deployed, [SECURITY.md](SECURITY.md) for what's _not_ yet safe to
deploy with real funds/user data, [DATABASE.md](DATABASE.md) for migration
details referenced below.

## Architecture

```
                        ┌─────────────┐
  Internet ── 80/443 ──▶│    nginx    │  TLS termination, security headers,
                        │ (reverse    │  rate limiting, routing by domain
                        │  proxy)     │
                        └──────┬──────┘
              ┌────────────────┼────────────────┬───────────────┐
              ▼                ▼                ▼               ▼
        app.example.com  admin.example.com  api.example.com  grafana.example.com
          ┌────────┐       ┌────────┐        ┌────────┐       ┌─────────┐
          │  web   │       │ admin  │        │  api   │       │ grafana │
          │ (3000) │       │ (3002) │        │ (3001) │       │ (basic  │
          └────────┘       └────────┘        └───┬────┘       │  auth)  │
                                                    │           └────┬────┘
                                    ┌───────────────┼───────────┐    │
                                    ▼               ▼           ▼    ▼
                              ┌──────────┐   ┌──────────┐  ┌─────────────┐
                              │ postgres │   │  redis   │  │  prometheus │
                              └──────────┘   └──────────┘  │  + loki     │
                                                            │  + promtail│
                                                            │  + node/pg/│
                                                            │  redis     │
                                                            │  exporters │
                                                            └─────────────┘
```

`api`, `web`, `admin` are internal-only (no host ports) - nginx is the only
public entry point. `postgres` and `redis` are internal-only and not
exposed even to the host.

## Prerequisites

- A Linux host with Docker Engine + the Compose plugin installed.
- DNS `A`/`AAAA` records for `WEB_DOMAIN`, `ADMIN_DOMAIN`, `API_DOMAIN`,
  `GRAFANA_DOMAIN` pointing at the host, before requesting TLS certs.
- This repo checked out on the host (or pulled via CI - see below).

## 1. Configure environment

```bash
cp .env.production.example .env.production
```

Fill in every value - `docker-compose.prod.yml` intentionally fails fast
(`${VAR:?message}`) on `POSTGRES_PASSWORD`, `REDIS_PASSWORD`, `JWT_SECRET`,
`GRAFANA_ADMIN_PASSWORD`, and the four `*_DOMAIN` vars if they're missing,
rather than silently starting with defaults. Generate secrets with:

```bash
openssl rand -base64 48
```

`CHAIN_RPC_URL` and the `*_SENTRY_DSN` vars are optional - leaving them
blank disables the blockchain listener / Sentry reporting for that service
respectively (both degrade gracefully; see `apps/api/src/instrument.ts` and
`apps/*/instrumentation.ts`).

## 2. TLS certificates

`nginx/templates/default.conf.template` expects
`nginx/certs/<domain>.crt` / `<domain>.key` for each of the four domains,
plus `nginx/certs/grafana.htpasswd` (basic auth in front of Grafana):

```bash
htpasswd -c nginx/certs/grafana.htpasswd <username>
```

For Let's Encrypt certs, the nginx service already serves
`/.well-known/acme-challenge/` from `nginx/certbot-www` on port 80 for the
HTTP-01 challenge. Typical flow with certbot in standalone/webroot mode:

```bash
certbot certonly --webroot -w nginx/certbot-www \
  -d app.example.com -d admin.example.com -d api.example.com -d grafana.example.com
# then copy/symlink the issued fullchain.pem/privkey.pem pairs into
# nginx/certs/<domain>.crt and nginx/certs/<domain>.key per domain
```

For a first deploy or local staging, self-signed certs work (browsers will
warn, which is expected):

```bash
for d in app admin api grafana; do
  openssl req -x509 -nodes -newkey rsa:2048 -days 365 \
    -keyout nginx/certs/${d}.example.com.key \
    -out nginx/certs/${d}.example.com.crt \
    -subj "/CN=${d}.example.com"
done
```

## 3. Build and start

```bash
docker compose -f docker-compose.prod.yml --env-file .env.production build
docker compose -f docker-compose.prod.yml --env-file .env.production up -d postgres redis
# wait for both to report healthy:
docker compose -f docker-compose.prod.yml ps

# run migrations once Postgres is up
docker compose -f docker-compose.prod.yml --env-file .env.production run --rm api \
  npx prisma migrate deploy --schema apps/api/prisma/schema.prisma

docker compose -f docker-compose.prod.yml --env-file .env.production up -d
```

Verify:

```bash
curl -f https://api.example.com/api/health/live   # process alive
curl -f https://api.example.com/api/health/ready  # DB + Redis reachable
```

> **Not build-tested in this repo's dev sandbox** - Docker Desktop wasn't
> available there, so the Dockerfiles and compose file were validated with
> `docker compose config` (syntax/interpolation) and by running the API's
> compiled `dist/main.js` and each Next.js app's `.next/standalone/server.js`
> directly outside a container. The CI pipeline (`docker-build` job in
> `.github/workflows/ci.yml`) does a real `docker build` of all three images
> on every push, which is the first point these get built for real - watch
> that job on the first push after cloning.

## 4. CI/CD

- **`.github/workflows/ci.yml`** - on every push/PR: install, build, lint,
  test the whole workspace, then a matrix job that actually builds all
  three Dockerfiles (not pushed) so a broken image is caught before merge.
- **`.github/workflows/cd.yml`** - on push to `main` (and `v*.*.*` tags):
  reuses the CI checks, then builds and pushes `api`, `web`, `admin` images
  to `ghcr.io/<owner>/<repo>-<app>` tagged with the short SHA, branch name,
  semver (on tags), and `latest`.

This pipeline does **not** deploy anywhere automatically - GHCR push is as
far as it goes without infrastructure-specific secrets (SSH keys, a
Kubernetes context, etc.) that don't belong in a template repo. To roll a
new build out to your host once images are published:

```bash
docker compose -f docker-compose.prod.yml pull
docker compose -f docker-compose.prod.yml up -d
```

Wire that into your own deploy mechanism (a self-hosted runner, a webhook,
Watchtower, or a manual SSH step) once you have a real host to target.

## 5. Monitoring

See [OPERATIONS.md](OPERATIONS.md) for the full day-to-day reference
(dashboard panel meanings, alert rule table, queue/worker details). Quick
summary:

- **Grafana** — `https://grafana.example.com` (basic auth + its own login,
  `GRAFANA_ADMIN_USER`/`GRAFANA_ADMIN_PASSWORD`). The "CDC Platform
  Overview" dashboard is provisioned automatically
  (`monitoring/grafana/dashboards/cdc-platform-overview.json`): API/Postgres/
  Redis up-down, API memory and request rate, host CPU, and a live API log
  panel from Loki.
- **Prometheus** — internal-only (`prometheus:9090` on the `cdc-internal`
  network); use Grafana's Explore view or `docker compose exec prometheus`
  rather than exposing it publicly. Alert rules live in
  `monitoring/prometheus/alerts.yml` (API/Postgres/Redis down, high API
  memory, low disk, high host CPU) — wire Prometheus's `alertmanager` (not
  included by default) or Grafana alerting to actually page/notify on them.
- **Logs** — Promtail ships every container's stdout/stderr to Loki,
  labeled by `container`/`service`/`project`. Query `{service="api"}` etc.
  in Grafana's Explore view.
- **Sentry** — set `API_SENTRY_DSN`/`WEB_SENTRY_DSN`/`ADMIN_SENTRY_DSN` to
  enable exception reporting per app. Health-check polling (`/api/health*`)
  is deliberately excluded from Sentry reporting (see
  `apps/api/src/common/all-exceptions.filter.ts`) since it's already
  covered by Prometheus alerting - Sentry is for unexpected errors, not
  expected infra-down signals.

## 6. Health check reference

Full REST/GraphQL surface: [API.md](API.md). Health-check semantics in
depth: [OPERATIONS.md](OPERATIONS.md#health-checks).

| Endpoint                | Purpose                          | Depends on              |
| ----------------------- | -------------------------------- | ----------------------- |
| `GET /api/health/live`  | Is the process alive?            | nothing external        |
| `GET /api/health/ready` | Can this instance serve traffic? | Postgres, Redis         |
| `GET /api/health`       | Full status (humans/dashboards)  | memory, Postgres, Redis |
| `GET /metrics`          | Prometheus scrape target         | —                       |

Docker's own `HEALTHCHECK` in each Dockerfile hits `/api/health/live` (api)
or `/` (web/admin) - use `docker compose ps` to see current health status.

## 7. Backups

```bash
./scripts/backup-postgres.sh   # -> backups/postgres/<db>_<timestamp>.sql.gz
./scripts/backup-redis.sh      # -> backups/redis/redis_<timestamp>.rdb
```

Both read `POSTGRES_USER`/`POSTGRES_DB`/`REDIS_PASSWORD` from
`.env.production` and prune anything older than `RETENTION_DAYS` (default
14). Schedule them with cron on the host, e.g.:

```cron
0 3 * * * cd /opt/cdc-platform && ./scripts/backup-postgres.sh >> /var/log/cdc-backup.log 2>&1
15 3 * * * cd /opt/cdc-platform && ./scripts/backup-redis.sh >> /var/log/cdc-backup.log 2>&1
```

Copy the `backups/` directory off-host regularly (S3, rsync to another
machine, etc.) - local backups don't survive host loss.

Restore:

```bash
./scripts/restore-postgres.sh backups/postgres/cdc_platform_20260101T030000Z.sql.gz
./scripts/restore-redis.sh backups/redis/redis_20260101T031500Z.rdb
```

Both are destructive and require typing a confirmation phrase interactively.

## 8. Rollback

Images are tagged by git SHA, so rolling back is repointing to a previous
tag:

```bash
docker compose -f docker-compose.prod.yml pull api:<previous-sha>
# or edit docker-compose.prod.yml's image refs / use an override file
docker compose -f docker-compose.prod.yml up -d api
```

For a schema rollback, restore the most recent pre-migration Postgres
backup (`scripts/restore-postgres.sh`) rather than attempting to
auto-reverse a Prisma migration.

## 9. Troubleshooting

- **`/api/health/ready` returns 503** — check `docker compose logs postgres
redis`; the response body names which dependency is down and why.
- **Nginx 502s** — the upstream app container isn't healthy yet or crashed;
  `docker compose ps` and `docker compose logs <service>`.
- **Prisma engine errors in the api container** — almost always a
  `binaryTargets` mismatch. `apps/api/prisma/schema.prisma` generates for
  `linux-musl-openssl-3.0.x` (the `node:20-alpine` runtime image); if you
  change the base image away from Alpine, add the matching target and
  re-run `prisma generate`.
- **Grafana dashboard has no data** — confirm `prometheus` and `loki` show
  healthy in `docker compose ps`, and that the Prometheus/Loki datasources
  in Grafana (Settings → Data sources) report "working" - they're
  provisioned from `monitoring/grafana/provisioning/datasources/`.

## 10. Security notes

**Read [SECURITY.md](SECURITY.md) before deploying this to handle real
user data or funds** — it documents concrete, unresolved gaps (plaintext
password comparison, no authorization enforcement on any resolver,
single-EOA contract ownership) that this deployment guide alone won't
surface. The notes below are infrastructure-level; SECURITY.md covers
the application/contract level.

- Helmet (API) and Next.js `headers()` (web/admin) set security headers at
  the app level; Nginx sets them again at the edge
  (`nginx/snippets/security-headers.conf`) - both layers matter if either
  is ever bypassed.
- `postgres` and `redis` are never exposed to the host or the public
  network in `docker-compose.prod.yml` - only reachable from other
  containers on `cdc-internal`.
- Rotate `JWT_SECRET`, `POSTGRES_PASSWORD`, `REDIS_PASSWORD`, and
  `GRAFANA_ADMIN_PASSWORD` independently of this repo (a secrets manager,
  not `.env.production` committed anywhere, even privately).
- Nginx rate-limits (`limit_req`) are set conservatively in
  `nginx/nginx.conf` - tune `rate=`/`burst=` in
  `nginx/templates/default.conf.template` once you know real traffic
  patterns.
