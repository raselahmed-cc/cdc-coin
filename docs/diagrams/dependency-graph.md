# Application Dependency Graph

Kept in sync with [ARCHITECTURE.md](../../ARCHITECTURE.md#dependency-graph).

```mermaid
graph TD
  web["apps/web"] -->|npm dep| apollo["@apollo/client"]
  web --> socketio["socket.io-client"]
  web --> sentry_next["@sentry/nextjs"]
  admin["apps/admin"] --> apollo
  admin --> socketio
  admin --> sentry_next
  api["apps/api"] --> nest["@nestjs/*"]
  api --> prisma["@prisma/client"]
  api --> bullmq["bullmq"]
  api --> ethers["ethers"]
  api --> sentry_node["@sentry/node"]
  api --> helmet["helmet"]
  contracts["apps/contracts"] --> hardhat["hardhat"]
  contracts --> oz["@openzeppelin/contracts"]

  web -.->|GraphQL/WebSocket at runtime, not a build dep| api
  admin -.->|GraphQL/WebSocket at runtime, not a build dep| api
  api -.->|reads deployed contract addresses at runtime| contracts
```

`web`/`admin` have no build-time dependency on `api` or `contracts` — the
relationship is entirely at runtime (HTTP/WebSocket, and reading a
deployed contract address from environment variables). No app in
`apps/*` currently depends on any package in `packages/*` — see
[ADR-002](../adr/ADR-002-monorepo.md) for why those packages exist
regardless.
