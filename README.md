# CDC Platform

A modular monorepo for a secure, scalable cryptocurrency ecosystem: a
user dashboard, an admin console, a GraphQL/WebSocket API, and on-chain
smart contracts, with production deployment infrastructure (Docker,
Nginx, Postgres, Redis, Prometheus/Grafana/Loki, Sentry, CI/CD).

**Read this before treating anything here as production-ready**: several
core pieces (real authentication, authorization enforcement, most
dashboard data) are intentionally scaffolded ahead of being wired to real
data — see [SECURITY.md](SECURITY.md) and [ROADMAP.md](ROADMAP.md) for
exactly what's real vs. mocked today. This documentation set is written
to make that distinction explicit everywhere, not to overstate progress.

## Project overview

CDC Platform is built as a family of applications sharing one domain
(users, wallets, the CDC token, staking, treasury). Today `apps/web`
(user dashboard), `apps/admin` (admin console), `apps/api` (backend), and
`apps/contracts` (smart contracts) are real and working; eight further
apps (`exchange`, `marketplace`, `nft`, `merchant`, `mobile`,
`payment-gateway`, `launchpad`, `docs`) are reserved scaffolds for later
phases — see [ARCHITECTURE.md](ARCHITECTURE.md#future-expansion).

## Features

- **User dashboard** (`apps/web`) — wallet connection (MetaMask/EIP-1193),
  dark mode, responsive layout, portfolio/transactions/staking/rewards/
  notifications/profile UI, live GraphQL system-status and WebSocket
  connection status.
- **Admin console** (`apps/admin`) — 14 pages (dashboard, users, wallets,
  treasury, transactions, staking, rewards, analytics, audit logs,
  settings, roles, permissions, notifications, announcements),
  role-based UI gating, charts, sortable/filterable/paginated/exportable
  data tables.
- **API** (`apps/api`) — GraphQL + REST + WebSocket on NestJS, Prisma/
  PostgreSQL persistence, BullMQ background job processing.
- **Blockchain integration** — `ethers.js`-based live event listener,
  idempotent on-chain event indexing, wallet/token-balance sync, reward
  calculation, automatic notifications, retry-with-backoff on every
  queue.
- **Smart contracts** (`apps/contracts`) — ERC-20 token, staking,
  treasury, multisig, timelock, vesting (Solidity 0.8.24 + OpenZeppelin).
- **Production infrastructure** — multi-stage Docker builds, Nginx
  (TLS, security headers, rate limiting), Prometheus + Grafana + Loki
  monitoring, Sentry error tracking, GitHub Actions CI/CD (build, lint,
  test, Docker build, GHCR publish), backup/restore scripts.

## Technology stack

| Layer            | Technology                                                                                      |
| ---------------- | ----------------------------------------------------------------------------------------------- |
| Frontend         | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Apollo Client, Socket.IO client |
| Backend          | NestJS 10, GraphQL (Apollo Server, code-first), Socket.IO, BullMQ                               |
| Database         | PostgreSQL 16, Prisma ORM                                                                       |
| Cache / queues   | Redis 7                                                                                         |
| Blockchain       | Solidity 0.8.24, Hardhat, OpenZeppelin, ethers.js v6                                            |
| Monorepo tooling | npm workspaces, Turborepo                                                                       |
| Infrastructure   | Docker (multi-stage), Nginx, Prometheus, Grafana, Loki/Promtail, Sentry                         |
| CI/CD            | GitHub Actions (build/lint/test, Docker image build + GHCR publish)                             |

Full rationale for each major choice: [`docs/adr/`](docs/adr/), indexed
in [DECISIONS.md](DECISIONS.md).

## Repository structure

```
cdc-platform/
├── apps/
│   ├── web/            Next.js user dashboard
│   ├── admin/           Next.js admin console
│   ├── api/             NestJS API (GraphQL, REST, WebSocket, BullMQ)
│   ├── contracts/        Hardhat smart contracts
│   └── (8 reserved scaffold apps — see ARCHITECTURE.md)
├── packages/
│   ├── shared/           cross-app utilities (not yet consumed)
│   ├── ui/               cross-app UI helpers (not yet consumed)
│   └── config/           cross-app config helpers (not yet consumed)
├── nginx/                reverse proxy config (production)
├── monitoring/           Prometheus / Grafana / Loki / Promtail config
├── scripts/              backup/restore scripts
├── docs/                 documentation deep-dives, diagrams, ADRs
├── docker-compose.yml         local dev: Postgres + Redis
├── docker-compose.prod.yml    full production stack
└── *.md                  root-level documentation (see below)
```

## Development setup

Prerequisites: Node.js ≥ 20, npm, Docker (for Postgres/Redis locally).

```bash
git clone https://github.com/raselahmed-cc/cdc-coin.git
cd cdc-coin
npm install
cp .env.example .env   # fill in values, see Environment Variables below
docker compose up -d   # starts Postgres + Redis for local dev
npm run dev             # runs every app's dev server via Turborepo
```

`apps/web` → `http://localhost:3000`, `apps/admin` →
`http://localhost:3002`, `apps/api` → `http://localhost:3001`
(`/graphql`, `/api/health`, `/api/docs` for Swagger, `/metrics`).

## Docker setup

**Local development** — `docker-compose.yml` runs just Postgres and
Redis; the apps themselves run via `npm run dev` against them.

**Production** — `docker-compose.prod.yml` runs the full stack
(api/web/admin + Postgres + Redis + Nginx + Prometheus + Grafana + Loki).
See [DEPLOYMENT.md](DEPLOYMENT.md) for the complete setup (TLS certs,
required secrets, first-deploy steps, CI/CD). Each app also has its own
production Dockerfile (`apps/api/Dockerfile`, etc.) — multi-stage,
non-root runtime user, `HEALTHCHECK` wired to that app's real health
endpoint. See [ADR-007](docs/adr/ADR-007-docker-multistage.md).

## Environment variables

Local dev: copy `.env.example` → `.env`. Production: copy
`.env.production.example` → `.env.production` (never commit either real
file — both are gitignored).

| Variable                                                                       | Used by         | Notes                                                                  |
| ------------------------------------------------------------------------------ | --------------- | ---------------------------------------------------------------------- |
| `DATABASE_URL`                                                                 | api             | Postgres connection string                                             |
| `REDIS_HOST` / `REDIS_PORT` / `REDIS_PASSWORD`                                 | api             | BullMQ + health check                                                  |
| `JWT_SECRET`                                                                   | api             | Signs access/refresh tokens                                            |
| `WEB_APP_URL`                                                                  | api             | CORS allowed origin (single origin today — see [API.md](API.md#cors))  |
| `NEXT_PUBLIC_API_URL`                                                          | web, admin      | Where the browser reaches the API                                      |
| `CHAIN_RPC_URL`                                                                | api             | EVM JSON-RPC endpoint; unset disables the blockchain listener entirely |
| `CDC_TOKEN_ADDRESS` / `STAKING_CONTRACT_ADDRESS`                               | api             | Deployed contract addresses (see [BLOCKCHAIN.md](BLOCKCHAIN.md))       |
| `*_SENTRY_DSN`                                                                 | api, web, admin | Per-app Sentry DSN; unset disables Sentry for that app                 |
| `POSTGRES_PASSWORD` / `REDIS_PASSWORD` / `GRAFANA_ADMIN_PASSWORD` / `*_DOMAIN` | production only | Required — `docker-compose.prod.yml` fails fast if any is missing      |

Full list with defaults: `.env.example`, `.env.production.example`.

## Running locally

```bash
npm run dev
```

Runs every workspace's `dev` script concurrently via Turborepo. Run a
single app instead with `npm run dev --workspace=@cdc-platform/api` (or
`web`/`admin`).

## Running tests

```bash
npm run test
```

See [TESTING.md](TESTING.md) for exactly what's covered today (it's
thin — stated plainly there, not overstated here) and
`npm run test --workspace=@cdc-platform/contracts` for the Hardhat
contract tests specifically.

## Build commands

```bash
npm run build   # every workspace, via Turborepo
npm run lint     # every workspace
```

Per-workspace: `npm run build --workspace=@cdc-platform/api`, etc.

## Deployment

See [DEPLOYMENT.md](DEPLOYMENT.md) for the complete guide: TLS setup,
`docker-compose.prod.yml`, first deploy, CI/CD, monitoring access,
backups, rollback, and troubleshooting.

## Documentation

| Document                           | Covers                                                                        |
| ---------------------------------- | ----------------------------------------------------------------------------- |
| [ARCHITECTURE.md](ARCHITECTURE.md) | System design, module boundaries, data flow, sequence diagrams                |
| [DECISIONS.md](DECISIONS.md)       | Architecture Decision Record index (full records in [`docs/adr/`](docs/adr/)) |
| [ROADMAP.md](ROADMAP.md)           | Completed / in progress / planned / future work                               |
| [CHANGELOG.md](CHANGELOG.md)       | Notable changes, by milestone                                                 |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Dev conventions, and the documentation-update rules this repo enforces        |
| [SECURITY.md](SECURITY.md)         | Threat model, auth/RBAC state, known risks, security checklist                |
| [API.md](API.md)                   | GraphQL schema, REST endpoints, WebSocket events, auth, rate limiting         |
| [DATABASE.md](DATABASE.md)         | Prisma schema, ER diagram, migrations, performance notes                      |
| [DEPLOYMENT.md](DEPLOYMENT.md)     | Docker, Compose, Nginx, TLS, migrations, rollback, backups                    |
| [BLOCKCHAIN.md](BLOCKCHAIN.md)     | Contracts, deployment, events, gas, security assumptions                      |
| [TOKENOMICS.md](TOKENOMICS.md)     | Supply, staking rewards, and an explicit list of what's not yet defined       |
| [TESTING.md](TESTING.md)           | What's tested, what isn't, how to run it                                      |
| [OPERATIONS.md](OPERATIONS.md)     | Monitoring, alerting, logging, queues, scaling                                |

Deeper reference material and diagram sources live under
[`docs/`](docs/) (`architecture/`, `database/`, `api/`, `contracts/`,
`security/`, `deployment/`, `operations/`, `diagrams/`, `adr/`, `assets/`).

## License

No `LICENSE` file exists in this repository yet — every workspace is
marked `"private": true`. Treat this as all-rights-reserved until a
license is explicitly added; don't assume MIT or any other permissive
license by default.
