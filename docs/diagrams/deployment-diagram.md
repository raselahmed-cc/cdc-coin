# Deployment Diagram

Docker network topology from `docker-compose.prod.yml` — kept in sync
with that file and [DEPLOYMENT.md](../../DEPLOYMENT.md). Shows which
services are reachable from the public internet vs. internal-only.

```mermaid
graph TB
  Internet((Internet))

  subgraph host["Docker host"]
    subgraph cdc_public["network: cdc-public"]
      nginx["nginx<br/>ports 80, 443"]
    end

    subgraph cdc_internal["network: cdc-internal (no host ports)"]
      api["api"]
      web["web"]
      admin["admin"]
      postgres[("postgres")]
      redis[("redis")]
      prometheus["prometheus"]
      grafana["grafana"]
      loki["loki"]
      promtail["promtail"]
      pgexp["postgres-exporter"]
      redisexp["redis-exporter"]
      nodeexp["node-exporter"]
    end

    nginx --> api
    nginx --> web
    nginx --> admin
    nginx --> grafana

    api --> postgres
    api --> redis
    web --> api
    admin --> api

    prometheus --> api
    prometheus --> pgexp
    prometheus --> redisexp
    prometheus --> nodeexp
    pgexp --> postgres
    redisexp --> redis

    promtail --> loki
    grafana --> prometheus
    grafana --> loki
  end

  Internet --> nginx
```

**Only `nginx` is on `cdc-public` and has host ports bound (80/443).**
Every other service is on `cdc-internal` only — `postgres` and `redis` in
particular are never reachable from the host or the public internet, only
from other containers on that network. See
[DEPLOYMENT.md](../../DEPLOYMENT.md) for the volumes, health checks, and
resource limits each service runs with.
