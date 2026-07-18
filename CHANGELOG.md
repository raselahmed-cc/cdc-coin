# Changelog

All notable changes to this project are documented here, following
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Entries are
never deleted — a reverted or superseded change gets a new entry, not a
rewritten history.

This project doesn't yet follow semantic versioning (every workspace is
still `0.1.0`) — entries below are grouped by milestone with the date
work landed, which is the meaningful unit of change so far.

## [Unreleased]

Nothing pending.

## [Milestone 9] - 2026-07-18 — Production deployment

### Added

- Multi-stage production Dockerfiles for `apps/api`, `apps/web`,
  `apps/admin` ([ADR-007](docs/adr/ADR-007-docker-multistage.md)).
- `docker-compose.prod.yml`: Nginx (TLS, security headers, rate limiting,
  subdomain routing), Postgres, Redis, Prometheus, Grafana, Loki,
  Promtail, postgres/redis/node exporters.
- `nginx/` — main config, per-domain templated server blocks, shared
  security-header/proxy snippets.
- `monitoring/` — Prometheus scrape config + alert rules, Grafana
  provisioning (datasources + one dashboard), Loki + Promtail config.
- Sentry integration in all three apps (`apps/api/src/instrument.ts`,
  `apps/web/instrumentation.ts`, `apps/admin/instrumentation.ts`) —
  DSN-gated, no-op when unset.
- `helmet` + `compression` middleware, `AllExceptionsFilter` (formats
  errors, reports 5xx to Sentry, excludes health-check polling from
  Sentry noise) in `apps/api`.
- Security headers in both Next.js apps' `next.config.ts`.
- `/api/health/live` and `/api/health/ready` endpoints (liveness vs.
  readiness split), backed by new `PrismaHealthIndicator` and
  `RedisHealthIndicator`.
- `scripts/backup-postgres.sh`, `scripts/backup-redis.sh`,
  `scripts/restore-postgres.sh`, `scripts/restore-redis.sh`.
- `.github/workflows/cd.yml` — builds and pushes `api`/`web`/`admin`
  images to GHCR on `main`/version tags.
- `docker-build` matrix job added to `.github/workflows/ci.yml` — real
  `docker build` of all three images on every push/PR.
- `.env.production.example`, `DEPLOYMENT.md`.
- Next.js `output: 'standalone'` for `apps/web`/`apps/admin`.

### Changed

- `docker-compose.yml` (dev): removed the obsolete `version:` key.
- `apps/api/prisma/schema.prisma`: added `linux-musl-openssl-3.0.x` to
  `generator client`'s `binaryTargets` — required for the Prisma engine
  to work inside the `node:20-alpine` runtime image.

### Fixed

- **Build-breaking**: `apps/api/tsconfig.json` (and `packages/shared`,
  `packages/ui`, `packages/config`) inherited `noEmit: true` from the
  shared `tsconfig.base.json` and never overrode it — `npm run build`
  type-checked successfully but emitted **zero** JavaScript, so
  `dist/main.js` never existed and `npm run start`/any production
  deployment would have failed outright. Found and fixed while
  investigating "fix all errors for server" ahead of this milestone.
- `apps/admin`'s dev server port (3001) collided with `apps/api`'s
  default port — moved to 3002 (carried over fix, first made in
  Milestone 7).
- `TransactionListenerService.onModuleInit`: a Postgres/Redis outage
  during startup used to throw unhandled and crash the entire Nest
  bootstrap, not just the blockchain listener. Split catch-up and live
  subscription into independently-failing try/catch blocks so a DB
  hiccup during historical backfill no longer also blocks real-time
  event capture from starting.

### Removed

- Root-level generic `Dockerfile` (single-stage, `npm run dev` as
  `CMD`) — replaced by the three per-app production Dockerfiles above.

## [Milestone 8] - 2026-07-18 — Blockchain integration

### Added

- `apps/api/src/modules/blockchain/`: `ChainProviderService` (ethers.js
  provider + contract instances, graceful no-RPC-configured handling),
  `TransactionListenerService` (bounded catch-up scan + live event
  subscription), `ChainSyncStateService` (last-processed-block
  persistence via the `Setting` table).
- Five BullMQ queues + processors: event indexing
  (`EventIndexerProcessor`), wallet sync, token balance sync, reward
  calculation, notifications dispatch — all with exponential-backoff
  retry (`DEFAULT_JOB_OPTIONS`, 5 attempts).
- `RewardCalculationScheduler` — `@Cron` job recalculating accrued
  rewards for all active stakes every 10 minutes.
- `chainHealth` GraphQL query.
- `TokenBalance` and `IndexedEvent` Prisma models,
  `nativeBalance`/`lastSyncedAt`/`lastSyncedBlock` columns on `Wallet`
  (migration `20260718070000_milestone8_blockchain`).
- `AppGateway.notifyUser()` — per-user WebSocket room (`user:<id>`),
  used for real-time notification push.
- `ethers` dependency in `apps/api`.

### Fixed

- `apps/api/src/modules/shared/websocket.module.ts` never imported
  `SharedModule` (which exports `JwtModule`), so `AppGateway` couldn't
  resolve its `JwtService` dependency and the API failed to boot at all
  once `WebSocketModule` was wired in.
- `@nestjs/apollo`/`@nestjs/graphql` were pinned to versions requiring
  Nest 11 + Apollo Server 5, while the rest of the API runs Nest 10 +
  Apollo Server 4 — GraphQL failed to mount. Re-pinned both to the
  `12.2.2` line that matches the installed stack.
- Added CORS to the API's HTTP server and the `/events` socket
  namespace so browser origins other than same-host could reach either.

### Security

- Documented (did not yet fix) the `Staking.sol` `Unstaked`-event-reuse
  issue found while implementing the reward-calculation pipeline — see
  [BLOCKCHAIN.md](BLOCKCHAIN.md).

## [Milestone 7] - 2026-07-18 — Admin dashboard

### Added

- `apps/admin`: 14-page console (`dashboard, users, wallets, treasury,
transactions, staking, rewards, analytics, audit-logs, settings,
roles, permissions, notifications, announcements`) under a shared
  `(console)` layout (sidebar + topbar).
- `lib/rbac.tsx` — 5 roles × 25 permissions, `RoleProvider`,
  `RequirePermission`/`Can` guards, client-side `RoleSwitcher`.
- Hand-rolled SVG chart components (line, bar, stacked-bar, sparkline)
  built against the dataviz skill's validated, colorblind-safe palette
  — no charting library dependency.
- Generic `DataTable` component: sort, search, per-column filters,
  pagination, real client-side CSV export.
- Seeded-random mock data generators per domain
  (`lib/mock/*.ts`) — deterministic (same PRNG seed) so SSR and
  client hydration never desync.
- Same Apollo Client / WebSocket integration pattern as `apps/web`.

### Fixed

- `apps/admin`'s dev port (3001) collided with `apps/api`.
- `apps/admin/tsconfig.json` had the same `baseUrl`-resolves-against-
  root-not-app-directory bug as `apps/web` (see Milestone 6) — fixed
  the same way.
- Two server-component pages (`dashboard`, `treasury`) were passing
  formatter functions as props into client chart components, which
  Next.js correctly rejects (functions aren't serializable across the
  RSC boundary) — made both pages client components.
- Next.js `typedRoutes` rejected the sidebar/mobile-nav's data-driven
  `<Link href>`s — fixed with the standard `Route` type cast rather
  than disabling the feature.

## [Milestone 6] - 2026-07-17 — User dashboard

### Added

- `apps/web/app/dashboard`: componentized dashboard (header, wallet
  connect button, theme toggle, portfolio overview, transactions,
  staking, rewards, notifications, profile, system status).
- `lib/hooks/use-wallet.tsx` — real MetaMask/EIP-1193 wallet connection
  (not a mock toggle).
- `lib/hooks/use-theme.tsx` — persisted dark/light mode via a Tailwind
  v4 custom `dark` variant keyed off a `data-theme` attribute.
- `lib/apollo-client.ts` + `lib/graphql/queries.ts` — real Apollo Client
  wired to the API's `/graphql` endpoint (`SYSTEM_STATUS_QUERY` against
  the three real `*Health` resolvers).
- `lib/hooks/use-live-socket.ts` — real `socket.io-client` connection to
  `/events`, reporting honest `unauthenticated`/`live`/`offline` status
  rather than faking a connected state.

### Fixed

- `apps/api`'s CORS was not enabled at all — added `app.enableCors()`.
- `apps/web/tsconfig.json`'s `baseUrl` was inherited from
  `tsconfig.base.json` and resolved against the monorepo root instead
  of the app directory, silently breaking the `@/*` path alias the
  moment it was actually used.

## [Milestones 1–5] - date unknown — Initial scaffold

Predates this changelog and this documentation effort — no record of the
original per-milestone scope survives (see [ROADMAP.md](ROADMAP.md) for
what's reconstructed from repository evidence). Baseline state before
Milestone 6 began: Turborepo + npm workspaces monorepo layout, minimal
`apps/web`/`apps/admin`/`apps/api`/`apps/contracts` scaffolds, 8
placeholder apps, the full initial Prisma schema (migration
`20260718000000_milestone3_schema`), auth/RBAC scaffolding
(`AuthService`, `JwtAuthGuard`, `RbacGuard`, decorators — none applied to
routes), and health-check-only GraphQL resolvers for `auth`/`users`/
`notifications`.
