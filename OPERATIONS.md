# Operations

Day-to-day operational reference for the production stack defined in
`docker-compose.prod.yml`. See [DEPLOYMENT.md](DEPLOYMENT.md) for first-
deploy setup and [ARCHITECTURE.md](ARCHITECTURE.md#infrastructure) for how
these pieces fit together.

## Monitoring

Grafana at `https://<GRAFANA_DOMAIN>` (basic auth + its own login) is the
primary operational dashboard — Prometheus and Loki are provisioned as
its datasources automatically (`monitoring/grafana/provisioning/`) and
are not intended to be accessed directly in normal operation (Prometheus
has no public port at all in `docker-compose.prod.yml`).

### Grafana dashboards

One provisioned dashboard today: **"CDC Platform Overview"**
(`monitoring/grafana/dashboards/cdc-platform-overview.json`, uid
`cdc-platform-overview`):

| Panel                         | Query                                                    | What it tells you                                                                                                                                   |
| ----------------------------- | -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| API / Postgres / Redis (stat) | `up{job="cdc-api"\|"postgres"\|"redis"}`                 | Is each component being scraped successfully right now                                                                                              |
| API memory (RSS)              | `process_resident_memory_bytes{job="cdc-api"}`           | Trend toward the 1GB container limit (`docker-compose.prod.yml`)                                                                                    |
| API request rate              | `rate(cdc_api_requests_total[5m])`                       | Traffic volume                                                                                                                                      |
| Active connections            | `cdc_api_active_connections`                             | — set via `MetricsService.setActiveConnections()`, **not currently called anywhere** — this panel will show a flat line until something wires it up |
| Host CPU usage                | `1 - avg(rate(node_cpu_seconds_total{mode="idle"}[5m]))` | Host-level saturation                                                                                                                               |
| API log stream                | Loki `{service="api"}`                                   | Live tail without leaving Grafana                                                                                                                   |

Add new panels/dashboards as JSON files under `monitoring/grafana/dashboards/`
— they're picked up automatically (`updateIntervalSeconds: 30` in the
dashboard provider config), no restart needed.

### Prometheus metrics

Scrape targets (`monitoring/prometheus/prometheus.yml`, 15s interval):

| Job        | Target                   | Source                                                                                                                                               |
| ---------- | ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `cdc-api`  | `api:3001/metrics`       | `apps/api`'s `MetricsService` (prom-client: default Node.js process metrics + `cdc_api_requests_total` counter + `cdc_api_active_connections` gauge) |
| `postgres` | `postgres-exporter:9187` | `prometheuscommunity/postgres-exporter`                                                                                                              |
| `redis`    | `redis-exporter:9121`    | `oliver006/redis_exporter`                                                                                                                           |
| `node`     | `node-exporter:9100`     | Host-level CPU/memory/disk/network                                                                                                                   |

`cdc_api_requests_total` is incremented by `MetricsService.incrementRequests()`
— **also not currently called from anywhere** (no interceptor wires it
up today, unlike `LoggingInterceptor` which does run on every request).
Both of these gaps mean the "API request rate" and "Active connections"
Grafana panels are currently non-functional placeholders — wiring
`incrementRequests()`/`setActiveConnections()` into `LoggingInterceptor`
(or a dedicated metrics interceptor) is a small, concrete fix.

### Alerts

Rules in `monitoring/prometheus/alerts.yml`, loaded by Prometheus but
**not connected to an Alertmanager or notification channel** — no
`alertmanager` service exists in `docker-compose.prod.yml`. Firing alerts
are visible in Prometheus/Grafana's alert views but won't page or notify
anyone until Alertmanager (or Grafana's own unified alerting, pointed at a
Slack/email/PagerDuty contact point) is added.

| Alert              | Condition                          | Severity |
| ------------------ | ---------------------------------- | -------- |
| `ApiDown`          | `up{job="cdc-api"} == 0` for 1m    | critical |
| `PostgresDown`     | `up{job="postgres"} == 0` for 1m   | critical |
| `RedisDown`        | `up{job="redis"} == 0` for 1m      | critical |
| `ApiHighMemory`    | API RSS > 900MB for 5m             | warning  |
| `HostDiskSpaceLow` | root filesystem < 10% free for 10m | warning  |
| `HostHighCpu`      | host CPU > 90% for 10m             | warning  |

### Logging (Loki)

Promtail ships every container's stdout/stderr to Loki, auto-labeled by
Docker service discovery (`container`, `service`, `project` labels —
`monitoring/promtail/promtail-config.yml`). Query in Grafana's Explore
view, e.g. `{service="api"}`, `{service="api"} |= "ERROR"`. 14-day
retention (`monitoring/loki/loki-config.yml`).

`apps/api`'s `LoggingInterceptor` logs `METHOD /path` on every request and
`METHOD /path completed` on response — plain text via Nest's default
`Logger`, not structured JSON. If log-volume-driven querying becomes a
problem, switching to structured (JSON) logging is the natural next step
— it isn't done today.

## Redis

Two roles today, on one Redis instance: BullMQ job storage (see
[BLOCKCHAIN.md](BLOCKCHAIN.md), [ADR-005](docs/adr/ADR-005-bullmq.md)) and
the health-check ping target (`RedisHealthIndicator`). Nothing currently
uses Redis as an application-level cache. Production Redis runs
`--appendonly yes` (AOF persistence) specifically because BullMQ job
durability depends on it — losing Redis data loses in-flight/queued jobs,
not just cache entries.

## Queue workers

Five BullMQ queues, all processed in-process by `apps/api` (no separate
worker process/deployment — the same Nest application instance that
serves HTTP/GraphQL also runs the `WorkerHost` processors):

| Queue                               | Processor                        | Triggered by                                                                                                                                                    |
| ----------------------------------- | -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `blockchain-event-indexing`         | `EventIndexerProcessor`          | `TransactionListenerService` (every captured chain event)                                                                                                       |
| `blockchain-wallet-sync`            | `WalletSyncProcessor`            | `EventIndexerProcessor` (on `Transfer`)                                                                                                                         |
| `blockchain-token-balance-sync`     | `TokenBalanceSyncProcessor`      | `EventIndexerProcessor` (on `Transfer`)                                                                                                                         |
| `blockchain-reward-calculation`     | `RewardCalculationProcessor`     | `EventIndexerProcessor` (on `Staked`/`Unstaked`) **and** `RewardCalculationScheduler` (`@Cron`, every 10 minutes, for all `Staking` rows with `status: ACTIVE`) |
| `blockchain-notifications-dispatch` | `NotificationsDispatchProcessor` | `EventIndexerProcessor` (all three event types)                                                                                                                 |

All five share `DEFAULT_JOB_OPTIONS`: 5 attempts, exponential backoff
(3s base delay), completed jobs pruned after 1h/500 count, failed jobs
kept 24h for inspection. Every processor logs on `@OnWorkerEvent('failed')`
with the attempt count — search Loki for `failed (attempt` to find
struggling jobs.

Because workers run in-process, scaling `api` horizontally (see
[Scaling](#scaling)) also scales worker concurrency — there's no separate
"worker" deployment to reason about independently, but it also means an
API replica handling a burst of HTTP traffic competes for the same event
loop as its queue processing.

## Health checks

Three endpoints, see [API.md](API.md#rest-endpoints) for the exact routes:

- **`/api/health/live`** — process alive only. Used by Docker's
  `HEALTHCHECK` in `apps/api/Dockerfile` and should be what any
  orchestrator's liveness probe hits — a Postgres/Redis outage should
  never cause a restart loop of an otherwise-healthy process.
- **`/api/health/ready`** — real Postgres (`SELECT 1`) and Redis (`PING`)
  checks, each with a short timeout so an unreachable dependency fails
  fast rather than hanging the check. Use this for load-balancer/
  orchestrator readiness gating.
- **`/api/health`** — both of the above combined, for humans/dashboards.

`web`/`admin` Docker healthchecks just hit `/` and check for a 2xx.

## Maintenance procedures

- **Deploying a new version**: see [DEPLOYMENT.md](DEPLOYMENT.md#3-build-and-start)
  and [DEPLOYMENT.md](DEPLOYMENT.md#4-cicd).
- **Database migration**: `docker compose -f docker-compose.prod.yml run
--rm api npx prisma migrate deploy --schema apps/api/prisma/schema.prisma`
  — run before restarting `api` with new code that depends on the schema
  change, and always take a backup first (`scripts/backup-postgres.sh`).
- **Rotating secrets**: update `.env.production`, then `docker compose -f
docker-compose.prod.yml up -d` to recreate affected containers with the
  new values. Redis/Postgres password rotation additionally requires
  updating the running database's actual credentials first (`ALTER USER`
  / Redis `CONFIG SET requirepass`) — the env var alone doesn't change
  what the database accepts.
- **Certificate renewal**: see [DEPLOYMENT.md](DEPLOYMENT.md#2-tls-certificates).
  Nginx does not auto-reload on cert file change — `docker compose -f
docker-compose.prod.yml exec nginx nginx -s reload` after replacing
  cert files, or restart the `nginx` service.
- **Log/metric retention**: Loki retains 14 days
  (`monitoring/loki/loki-config.yml`), Prometheus retains 15 days
  (`--storage.tsdb.retention.time=15d` in `docker-compose.prod.yml`).
  Adjust both if compliance/debugging needs differ.

## Scaling

Nothing in this stack is horizontally scaled today — each service in
`docker-compose.prod.yml` is a single instance with per-service CPU/memory
limits (`deploy.resources.limits`). Headroom before any scaling work is
needed:

- **`api`**: stateless except for its in-process BullMQ workers (see
  [Queue workers](#queue-workers)) — safe to run multiple replicas behind
  Nginx once needed, but the `TransactionListenerService`'s live
  blockchain subscription would run redundantly in every replica unless
  it's made leader-elected first (not implemented — running two replicas
  today would double-process every chain event, though `IndexedEvent`'s
  unique constraint would prevent duplicate _writes_, just not duplicate
  _work_).
- **`postgres`/`redis`**: single instance, no replication/clustering.
  Vertical scaling (raise the `deploy.resources.limits`) is the first
  lever; read replicas or Redis Cluster are not configured and would be a
  deliberate architecture change (new ADR) when actually needed.
- **`web`/`admin`**: fully stateless, safe to scale horizontally behind
  Nginx with no code changes.

Don't scale preemptively — use the Grafana dashboard and alert thresholds
above to decide when a specific component is actually resource-
constrained, per the general engineering guidance in this repo against
premature complexity.
