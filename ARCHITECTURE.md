# Architecture

This is the source of truth for CDC Platform's system architecture. It
reflects the code as it exists today, including gaps and mocked pieces —
see [`docs/adr/`](docs/adr/) for _why_ each major decision was made, and
[ROADMAP.md](ROADMAP.md) for what isn't built yet.

**Keep this current.** Whenever a module boundary, data flow, or
infrastructure component changes, update this file (and the relevant
diagram in [`docs/diagrams/`](docs/diagrams/)) in the same commit.

## Contents

- [High-Level Architecture](#high-level-architecture)
- [Application Architecture](#application-architecture)
- [Backend Architecture](#backend-architecture)
- [Frontend Architecture](#frontend-architecture)
- [Infrastructure](#infrastructure)
- [Module Boundaries](#module-boundaries)
- [Data Flow](#data-flow)
- [Sequence Diagrams](#sequence-diagrams)
- [Dependency Graph](#dependency-graph)
- [Future Expansion](#future-expansion)

---

## High-Level Architecture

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
the host or public network — see `docker-compose.prod.yml`. Full detail:
[docs/diagrams/system-diagram.md](docs/diagrams/system-diagram.md).

## Application Architecture

```
cdc-platform/
├── apps/
│   ├── web/          Next.js 15 App Router — user dashboard (real)
│   ├── admin/         Next.js 15 App Router — admin console, 14 pages (real)
│   ├── api/           NestJS — GraphQL + REST + WebSocket + BullMQ (real)
│   ├── contracts/      Hardhat — Solidity contracts (real, see BLOCKCHAIN.md)
│   ├── docs/           scaffold — echoes "Docs scaffold ready", no app code
│   ├── exchange/       scaffold
│   ├── launchpad/      scaffold
│   ├── marketplace/    scaffold
│   ├── merchant/       scaffold
│   ├── mobile/         scaffold
│   ├── nft/            scaffold
│   └── payment-gateway/ scaffold
├── packages/
│   ├── shared/        readEnv/getEnvironmentLabel helpers — not yet imported by any app
│   ├── ui/             createBrandSurface helper — not yet imported by any app
│   └── config/         DEFAULT_PORT/getServiceUrl helpers — not yet imported by any app
└── docs/                this documentation tree
```

The eight `scaffold` apps have a `package.json` with zero dependencies and
a `build` script that only echoes a placeholder string — they exist as
reserved names/directories for the phases described in
[Future Expansion](#future-expansion) and [ROADMAP.md](ROADMAP.md), not as
partially-built features.

`packages/*` are real, buildable TypeScript packages (see
[ADR-002](docs/adr/ADR-002-monorepo.md)) but nothing currently imports
them — they're the intended seam for cross-app code sharing once a second
app needs what `apps/web`/`apps/admin` already duplicate (theme hook,
Apollo Client setup, WebSocket hook).

## Backend Architecture

### NestJS module organization

```mermaid
graph TD
  AppModule --> GraphQLModule
  AppModule --> BullModuleRoot["BullModule.forRoot (Redis connection)"]
  AppModule --> TerminusModule
  AppModule --> ScheduleModule
  AppModule --> PrismaModule["PrismaModule (@Global)"]
  AppModule --> SharedModule
  AppModule --> WebSocketModule
  AppModule --> BlockchainModule
  AppModule --> AuthModule
  AppModule --> UsersModule
  AppModule --> NotificationsModule
  AppModule --> HealthModule

  SharedModule --> JwtModule
  SharedModule --> RbacGuard
  SharedModule --> JwtAuthGuard
  WebSocketModule --> SharedModule
  WebSocketModule --> AppGateway

  BlockchainModule --> WebSocketModule
  BlockchainModule --> ChainProviderService
  BlockchainModule --> TransactionListenerService
  BlockchainModule --> EventIndexerProcessor
  BlockchainModule --> WalletSyncProcessor
  BlockchainModule --> TokenBalanceSyncProcessor
  BlockchainModule --> RewardCalculationProcessor
  BlockchainModule --> NotificationsDispatchProcessor
  BlockchainModule --> RewardCalculationScheduler

  AuthModule --> SharedModule
  HealthModule --> PrismaHealthIndicator
  HealthModule --> RedisHealthIndicator
```

`PrismaModule` is `@Global` — every module gets `PrismaService` without an
explicit import. Every other cross-module dependency above is an explicit
`imports: [...]` in that module's `@Module()` decorator.

### GraphQL

Code-first via `@nestjs/graphql` + Apollo Server (`autoSchemaFile: true`),
mounted at `/graphql` (not prefixed with `/api` — see [API.md](API.md) for
why). One resolver per feature module: `AuthResolver`, `UsersResolver`,
`NotificationsResolver`, `BlockchainResolver`. See
[ADR-001](docs/adr/ADR-001-graphql.md) for why GraphQL over REST, and
[API.md](API.md) for the exact current schema (today: health-check-shaped
queries + `login`/`refresh` mutations — no subscriptions yet).

### WebSocket

`AppGateway` (`@nestjs/websockets` + Socket.IO) at namespace `/events`.
`handleConnection` requires a bearer JWT in the handshake and joins the
socket to a `user:<id>` room on success; anonymous connections are
disconnected immediately. `notifyUser(userId, event, payload)` pushes to
every socket a user currently has open — used by
`NotificationsDispatchProcessor` for real-time notification delivery (see
[Notifications sequence](#notifications)).

### Background jobs

BullMQ on Redis, five queues under `BlockchainModule` — see
[ADR-005](docs/adr/ADR-005-bullmq.md) and [BLOCKCHAIN.md](BLOCKCHAIN.md)
for the full pipeline (transaction listener → event indexing → wallet
sync / token balance sync / reward calculation → notifications).

### Authentication flow

`AuthService.loginWithEmail` checks `User.passwordHash` (currently plain
equality — **not hashed**, see [SECURITY.md](SECURITY.md)) and issues a
signed access + refresh JWT pair via `@nestjs/jwt`, recording the refresh
token's hash in `Session`. `refreshToken` verifies and rotates. Neither
`apps/web` nor `apps/admin` currently calls these mutations from any UI —
there is no login page in either app yet. See
[Authentication sequence](#authentication).

### Authorization

`JwtAuthGuard` + `RbacGuard` + `@Roles()`/`@Permissions()` decorators exist
in `apps/api/src/modules/shared/` but are **not applied to any resolver or
controller** today. See [ADR-008](docs/adr/ADR-008-rbac-scaffolding.md)
and [SECURITY.md](SECURITY.md) for the full, honest state of this gap.

## Frontend Architecture

Both `apps/web` and `apps/admin` are Next.js 15 App Router, TypeScript,
Tailwind v4.

### Routing

- `apps/web`: `/` (marketing splash) and `/dashboard` (the real
  dashboard — wallet, portfolio, transactions, staking, rewards,
  notifications, profile, system status).
- `apps/admin`: `/` (marketing splash) and a `(console)` route group with
  14 pages sharing one layout (sidebar + topbar):
  `dashboard, users, wallets, treasury, transactions, staking, rewards,
analytics, audit-logs, settings, roles, permissions, notifications,
announcements`.

### State management

No global state library (Redux/Zustand/Jotai). State is React
Context (`ThemeProvider`, `WalletProvider` in `web`; `ThemeProvider`,
`RoleProvider` in `admin`) plus component-local `useState` for
page-specific data (mock datasets, filters, pagination).

### Component hierarchy

Both apps follow the same pattern: `app/<route>/page.tsx` composes
presentational components from `components/`, which read data via either
Apollo Client hooks (real GraphQL calls) or directly from `lib/mock-data.ts`
/ `lib/mock/*.ts` (static or seeded-random datasets — see
[Data Flow](#data-flow) for which is which per feature).

### Data fetching

`@apollo/client` (`lib/apollo-client.ts` in each app) pointed at
`${NEXT_PUBLIC_API_URL}/graphql`. Only `SYSTEM_STATUS_QUERY`
(`authHealth`, `usersHealth`, `notificationsHealth`, and `chainHealth` in
`admin`) is a real query against live resolvers today — every other
dashboard section (portfolio, transactions, staking, users, wallets,
treasury, etc.) reads from local mock data because the corresponding
GraphQL resolvers don't exist yet (see [API.md](API.md) and
[ROADMAP.md](ROADMAP.md)).

### Caching

Apollo's `InMemoryCache` with `fetchPolicy: 'cache-and-network'` on the
one real query; no other caching layer (no SWR, no `next/cache` directives
beyond Next's defaults) since nothing else fetches from a real backend
yet.

### Error handling

- Sentry (`instrumentation.ts` in both apps) captures server-side/route-
  handler errors when `SENTRY_DSN` is set — no-op otherwise.
- `apps/api`'s `AllExceptionsFilter` formats every unhandled exception
  into a consistent JSON envelope and reports 5xx errors to Sentry,
  explicitly excluding `/api/health*` polling from Sentry noise (see
  [OPERATIONS.md](OPERATIONS.md)).
- No client-side React error boundaries are in place yet in either
  Next.js app.

## Infrastructure

| Component           | Role                                                                                         | Config                                                                |
| ------------------- | -------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| **Nginx**           | TLS termination, security headers, rate limiting, subdomain routing to web/admin/api/grafana | `nginx/`                                                              |
| **Docker**          | Multi-stage production images for api/web/admin                                              | `apps/*/Dockerfile`, [ADR-007](docs/adr/ADR-007-docker-multistage.md) |
| **Redis**           | BullMQ job storage + (future) caching                                                        | `docker-compose.prod.yml`                                             |
| **PostgreSQL**      | Primary datastore                                                                            | `docker-compose.prod.yml`, [DATABASE.md](DATABASE.md)                 |
| **Prometheus**      | Metrics scraping (api, postgres-exporter, redis-exporter, node-exporter)                     | `monitoring/prometheus/`                                              |
| **Grafana**         | Dashboards + alerting UI, provisioned datasources/dashboard                                  | `monitoring/grafana/`                                                 |
| **Loki + Promtail** | Log aggregation from every container                                                         | `monitoring/loki/`, `monitoring/promtail/`                            |
| **CI/CD**           | Build/lint/test/docker-build on every push; image publish to GHCR on `main`                  | `.github/workflows/`                                                  |

**Cloudflare** is not currently part of the stack — no Cloudflare
configuration exists in this repo. If/when it's introduced (CDN, DDoS
protection, or DNS in front of nginx), it belongs in front of the nginx
layer in the diagram above; document the change here and in
[DEPLOYMENT.md](DEPLOYMENT.md) when it happens.

Full detail: [DEPLOYMENT.md](DEPLOYMENT.md),
[OPERATIONS.md](OPERATIONS.md).

## Module Boundaries

| Module                             | Responsibility                                                                                                                            | Does **not** own                                                                                          |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `apps/web`                         | User-facing dashboard rendering, wallet connection UI, real-time notification display                                                     | Business logic, data persistence, on-chain writes                                                         |
| `apps/admin`                       | Internal operations UI: user/wallet/treasury management, RBAC administration, analytics views                                             | Real permission enforcement (client-side only today, see [ADR-008](docs/adr/ADR-008-rbac-scaffolding.md)) |
| `apps/api` — `AuthModule`          | Credential verification, JWT issuance/refresh, session records                                                                            | Password hashing (not yet implemented — see [SECURITY.md](SECURITY.md)), authorization enforcement        |
| `apps/api` — `UsersModule`         | User domain (currently a health-check stub)                                                                                               | —                                                                                                         |
| `apps/api` — `NotificationsModule` | Notification domain (currently a health-check stub; real notification writes happen via `BlockchainModule`'s processor, not this module)  | —                                                                                                         |
| `apps/api` — `BlockchainModule`    | ethers.js chain connection, event listening, event indexing, wallet/token-balance sync, reward calculation, chain-triggered notifications | Wallet custody, transaction signing (read-only chain access)                                              |
| `apps/api` — `HealthModule`        | Liveness/readiness/full health reporting                                                                                                  | —                                                                                                         |
| `apps/api` — `SharedModule`        | JWT signing config, RBAC guard primitives, Prisma access                                                                                  | —                                                                                                         |
| `apps/api` — `WebSocketModule`     | Real-time push to connected clients                                                                                                       | —                                                                                                         |
| `apps/contracts`                   | On-chain logic: token, staking, treasury, multisig, timelock, vesting                                                                     | Off-chain indexing/state (that's `apps/api`'s `BlockchainModule`)                                         |
| `packages/shared` `ui` `config`    | Reserved cross-app utility seam                                                                                                           | Currently nothing — not consumed anywhere                                                                 |

## Data Flow

Primary read/write path, as requested:

```mermaid
graph LR
  U[User] --> N[Next.js<br/>apps/web or apps/admin]
  N --> G[GraphQL<br/>/graphql]
  G --> S[NestJS<br/>resolvers/services]
  S --> P[Prisma<br/>PrismaService]
  P --> DB[(PostgreSQL)]
  S --> C[ethers.js<br/>ChainProviderService]
  C --> B[Blockchain<br/>EVM chain]
  B -.->|events, via<br/>TransactionListenerService| S
```

**Current reality check** — most of this path is built and wired, but not
every screen exercises the full chain yet:

- **Real, end-to-end today**: `Api → Prisma → PostgreSQL` (every module
  that touches data), `Api → ethers.js → Blockchain` (the listener reads
  and subscribes; `ChainProviderService` also does live contract reads for
  reward calculation).
- **Real but not yet reached from the UI**: `Next.js → GraphQL → NestJS`
  works end-to-end for the system-status queries the dashboards actually
  call; the _rest_ of each dashboard (portfolio, transactions, staking
  data, user/wallet/treasury tables in the admin console) is `Next.js`
  reading local mock data directly — the GraphQL hop is skipped because
  the corresponding resolver doesn't exist yet.
- **Blockchain → NestJS is real and running**: `TransactionListenerService`
  subscribes to live contract events and feeds them through BullMQ into
  Postgres writes and WebSocket notifications (verified against a real
  local chain during Milestone 8/9 development — see
  [BLOCKCHAIN.md](BLOCKCHAIN.md)).

## Sequence Diagrams

Each diagram below states plainly which parts are real end-to-end,
partially real, or not yet implemented — the goal is to save the next
engineer from mis-trusting a diagram over the code. Standalone copies live
in [`docs/diagrams/`](docs/diagrams/).

### Authentication

_Real: the mutation resolvers, JWT issuance, session persistence._
_Not real: no UI in either Next.js app calls this yet; passwords are
compared in plaintext, not hashed — see [SECURITY.md](SECURITY.md)._

```mermaid
sequenceDiagram
  actor U as User
  participant FE as Next.js (not yet built)
  participant R as AuthResolver
  participant S as AuthService
  participant DB as PostgreSQL

  U->>FE: enter email + password
  FE->>R: mutation login(email, password)
  R->>S: loginWithEmail(email, password)
  S->>DB: User.findUnique({ email })
  DB-->>S: user row
  S->>S: compare passwordHash (plaintext ==, not hashed)
  S->>S: sign access + refresh JWT
  S->>DB: Session.create({ tokenHash: refreshToken, ... })
  S-->>R: { accessToken, refreshToken }
  R-->>FE: JSON-encoded token pair
  FE-->>U: (no UI currently stores/uses this)
```

### Wallet Login (browser wallet connect)

_Real: MetaMask/EIP-1193 connect in `apps/web`'s `useWallet` hook._
_Not real: connecting a wallet does not create a platform session — no
signature challenge, no backend call at all._

```mermaid
sequenceDiagram
  actor U as User
  participant FE as apps/web (useWallet hook)
  participant MM as Browser wallet (MetaMask etc.)

  U->>FE: click "Connect wallet"
  FE->>MM: eth_requestAccounts
  MM-->>U: approve/reject prompt
  MM-->>FE: [address], chainId
  FE->>FE: store address/chainId in WalletProvider context
  Note over FE: No call to apps/api - the wallet address<br/>is not linked to any User/Session record.
```

### Token Transfer

_Real: on-chain `Transfer` events are caught live and indexed — verified
against a real local chain (Hardhat) with real transfers during
development._
_Not real: no UI initiates a transfer; this is the listener/indexing side
only._

```mermaid
sequenceDiagram
  participant Chain as CDCPlatformToken (on-chain)
  participant Listener as TransactionListenerService
  participant Q1 as blockchain-event-indexing queue
  participant Idx as EventIndexerProcessor
  participant DB as PostgreSQL
  participant Q2 as wallet-sync / token-balance-sync queues
  participant Q3 as notifications-dispatch queue

  Chain-->>Listener: Transfer(from, to, value) event
  Listener->>Q1: enqueue (jobId = txHash-logIndex)
  Q1->>Idx: process job
  Idx->>DB: upsert IndexedEvent (idempotent)
  Idx->>Q2: enqueue wallet-sync + token-balance-sync for from & to
  Idx->>Q3: enqueue notification for recipient
  Q2-->>DB: update Wallet.nativeBalance / TokenBalance
  Q3-->>DB: create Notification row
```

### Staking

_Real: `Staking.sol`'s `stake()`, the on-chain event capture, and
event-triggered reward-calculation enqueue._
_Not real: the admin/web UI's "Stake" buttons update local component
state only (`StakingPanel`'s "Stake queued ✓") — they do not call the
contract or any backend mutation._

```mermaid
sequenceDiagram
  actor U as User (via wallet/script, not app UI)
  participant Chain as Staking.sol
  participant Listener as TransactionListenerService
  participant Idx as EventIndexerProcessor
  participant RQ as reward-calculation queue
  participant RP as RewardCalculationProcessor
  participant DB as PostgreSQL

  U->>Chain: stake(amount)
  Chain-->>Listener: Staked(user, amount) event
  Listener->>Idx: enqueue + index event
  Idx->>RQ: enqueue calculate-reward { address }
  RQ->>RP: process job
  RP->>Chain: pendingReward(address) [live read]
  RP->>DB: upsert Reward (status PENDING)
  Idx-->>DB: (via notifications-dispatch) create "Stake confirmed" Notification
```

### Reward Claim

_Real: `Staking.sol`'s `unstake()` pays out principal + reward atomically
on-chain; the listener finalizes the ledger from the confirmed event._
_Not real: the admin/web UI's "Claim"/"Claim all" buttons are local
optimistic state — no contract call, no mutation._

```mermaid
sequenceDiagram
  actor U as User (via wallet/script, not app UI)
  participant Chain as Staking.sol
  participant Listener as TransactionListenerService
  participant Idx as EventIndexerProcessor
  participant RQ as reward-calculation queue
  participant RP as RewardCalculationProcessor
  participant DB as PostgreSQL

  U->>Chain: unstake()
  Chain->>Chain: pay out principal + reward, delete stake
  Chain-->>Listener: Unstaked(user, amount, reward) event
  Listener->>Idx: enqueue + index event
  Idx->>RQ: enqueue calculate-reward { address, finalize: true, rewardOverride: reward }
  RQ->>RP: process job
  RP->>DB: $transaction: Staking.status = COMPLETED, Reward.create(status COMPLETED)
  Idx-->>DB: (via notifications-dispatch) create "Unstake confirmed" Notification
```

### Notifications

_Real, end-to-end, including the live push._

```mermaid
sequenceDiagram
  participant Trigger as Any blockchain event (Transfer/Staked/Unstaked)
  participant Q as notifications-dispatch queue
  participant NP as NotificationsDispatchProcessor
  participant DB as PostgreSQL
  participant GW as AppGateway (WebSocket /events)
  participant FE as Connected browser (web/admin)

  Trigger->>Q: enqueue { address, title, message, type }
  Q->>NP: process job
  NP->>DB: Wallet.findFirst({ address }) -> userId
  NP->>DB: Notification.create(...)
  NP->>GW: notifyUser(userId, 'notification', payload)
  GW-->>FE: emit 'notification' to room user:<id> (if connected)
  Note over FE: apps/web's NotificationsPanel currently<br/>renders mock data, not this live event -<br/>see ROADMAP.md.
```

## Dependency Graph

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
`apps/*` currently depends on any package in `packages/*` (see
[Application Architecture](#application-architecture)).

## Future Expansion

The eight scaffold apps (`apps/docs`, `exchange`, `launchpad`,
`marketplace`, `merchant`, `mobile`, `nft`, `payment-gateway`) reserve the
directory/package name and plug into the existing Turborepo pipelines
(`build`/`lint`/`test`/`dev`) the moment real code lands — no monorepo
config changes are needed to bring one online. See
[ROADMAP.md](ROADMAP.md) for sequencing.

**Microservice migration strategy**: not needed yet, and premature to
design in detail — `apps/api` is a single NestJS monolith with clean
module boundaries (see [Module Boundaries](#module-boundaries)) that map
reasonably well to future service splits (e.g. `BlockchainModule` as its
own service once indexing volume justifies independent scaling). The
existing BullMQ queues are already a natural seam: a queue's producer and
consumer don't have to live in the same process. Revisit this only when a
specific module's resource needs (not a general "microservices are
better" instinct) demand it — see
[OPERATIONS.md](OPERATIONS.md#scaling) for current scaling headroom.
