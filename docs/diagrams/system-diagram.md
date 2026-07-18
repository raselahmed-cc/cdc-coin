# System Diagram

Kept in sync with [ARCHITECTURE.md](../../ARCHITECTURE.md#high-level-architecture)
— update both together.

```mermaid
graph TB
  subgraph Internet
    User[User browser]
    Admin[Admin browser]
    Chain[EVM chain<br/>CDCPlatformToken / Staking]
  end

  subgraph Edge
    Nginx[nginx<br/>TLS, security headers,<br/>rate limiting, routing]
  end

  subgraph Apps
    Web["apps/web<br/>Next.js 15 (port 3000)"]
    AdminApp["apps/admin<br/>Next.js 15 (port 3002)"]
    Api["apps/api<br/>NestJS (port 3001)<br/>GraphQL + REST"]
  end

  subgraph Data
    PG[(PostgreSQL 16)]
    Redis[(Redis 7)]
  end

  subgraph Observability
    Prom[Prometheus]
    Grafana[Grafana]
    Loki[Loki + Promtail]
    Sentry[Sentry]
  end

  User -->|HTTPS| Nginx
  Admin -->|HTTPS| Nginx
  Nginx --> Web
  Nginx --> AdminApp
  Nginx --> Api
  Nginx --> Grafana

  Web -->|GraphQL over HTTPS| Api
  Web -->|WebSocket /events| Api
  AdminApp -->|GraphQL over HTTPS| Api
  AdminApp -->|WebSocket /events| Api

  Api --> PG
  Api -->|BullMQ jobs + cache| Redis
  Api -->|ethers.js JSON-RPC<br/>listener + reads| Chain

  Api -.->|errors| Sentry
  Web -.->|errors| Sentry
  AdminApp -.->|errors| Sentry

  Prom -->|scrape /metrics| Api
  Prom --> PG
  Prom --> Redis
  Loki --> Api
  Loki --> Web
  Loki --> AdminApp
  Grafana --> Prom
  Grafana --> Loki
```

Three application services (`web`, `admin`, `api`) sit behind nginx, the
only publicly-exposed component. Postgres and Redis are never exposed to
the host or public network — see `docker-compose.prod.yml` and the
[Deployment Diagram](deployment-diagram.md) for the network-topology view
of the same system.
