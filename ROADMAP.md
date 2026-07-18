# Roadmap

Tracked by milestone. Milestones 6 onward are recorded from direct
first-hand work in this repository; **Milestones 1–5 predate this
documentation effort and no record of their original scope survives**
(this repo's git history starts from a single squashed "Initial commit" —
see [CHANGELOG.md](CHANGELOG.md)) — their descriptions below are
reconstructed from repository evidence (the `20260718000000_milestone3_schema`
migration name, the existing auth/RBAC/notifications scaffolding, the
README's "Phase 1 scaffold" framing) and are marked as inferred, not
verified against an original spec.

## Completed

| Milestone | Scope                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Confidence                 |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| 1         | Monorepo initialization: Turborepo + npm workspaces, `apps/*`/`packages/*` layout, shared `tsconfig.base.json`/ESLint/Prettier config                                                                                                                                                                                                                                                                                                                                                                                                                       | Inferred                   |
| 2         | App scaffolding: `apps/web`, `apps/admin`, `apps/api`, `apps/contracts` created with minimal boilerplate; 8 placeholder apps (`docs`, `exchange`, `launchpad`, `marketplace`, `merchant`, `mobile`, `nft`, `payment-gateway`) reserved for later phases                                                                                                                                                                                                                                                                                                     | Inferred                   |
| 3         | Database schema: the full initial Prisma schema (identity/RBAC, wallets, sessions, notifications, audit log, settings, treasury, referrals, staking, rewards, transactions, admin/API keys) — see [DATABASE.md](DATABASE.md)                                                                                                                                                                                                                                                                                                                                | Confirmed (migration name) |
| 4         | Auth/RBAC scaffolding: `AuthService`/`AuthResolver` (login/refresh JWT issuance), `JwtAuthGuard`/`RbacGuard`/`Roles`/`Permissions` decorators — present but not yet applied to any route, see [ADR-008](docs/adr/ADR-008-rbac-scaffolding.md)                                                                                                                                                                                                                                                                                                               | Inferred                   |
| 5         | Core API module scaffolding: `UsersModule`, `NotificationsModule`, `HealthModule` (health-check-only resolvers/controllers), `MetricsService`, `LoggingInterceptor`                                                                                                                                                                                                                                                                                                                                                                                         | Inferred                   |
| **6**     | **User dashboard** (`apps/web`): wallet connect (MetaMask/EIP-1193), dark mode, responsive layout, portfolio/transactions/staking/rewards/notifications/profile UI, real GraphQL system-status query, real WebSocket connection status                                                                                                                                                                                                                                                                                                                      | Confirmed                  |
| **7**     | **Admin dashboard** (`apps/admin`): 14 pages, RBAC (5 roles × 25 permissions, client-side), hand-rolled SVG chart components, generic `DataTable` (sort/filter/paginate/CSV export), same GraphQL/WebSocket integration as `apps/web`                                                                                                                                                                                                                                                                                                                       | Confirmed                  |
| **8**     | **Blockchain integration** (`apps/api`): `ethers.js` chain provider, live + catch-up transaction listener, BullMQ event indexing with idempotent `IndexedEvent` records, wallet/token-balance sync, on-chain reward calculation, automatic notifications (DB + WebSocket push), retry-with-backoff on every queue                                                                                                                                                                                                                                           | Confirmed                  |
| **9**     | **Production deployment prep**: multi-stage Dockerfiles (api/web/admin), `docker-compose.prod.yml` (Nginx, Postgres, Redis, Prometheus, Grafana, Loki/Promtail, exporters), Sentry, security headers, liveness/readiness health checks, backup/restore scripts, CI Docker-build job + GHCR publish workflow, `DEPLOYMENT.md`. Also fixed a build-breaking bug found during this milestone: `noEmit: true` inherited from the shared `tsconfig.base.json` silently prevented `apps/api` (and `packages/shared`/`ui`/`config`) from ever emitting compiled JS | Confirmed                  |

## In Progress

Nothing is actively in progress as of this writing — Milestone 9 closed
out the initial production-readiness pass. The next work is listed under
**Planned** below, prioritized by [SECURITY.md](SECURITY.md)'s checklist
and the gaps this documentation pass surfaced.

## Planned

Ordered roughly by priority (security/correctness gaps first, then
feature completeness):

1. **Real authentication end-to-end** — a login UI in `apps/web`/`apps/admin`,
   password hashing (`AuthService` currently does plaintext comparison),
   session/token storage on the client.
2. **Apply authorization everywhere** — `@UseGuards(JwtAuthGuard, RbacGuard)`
   on every non-public resolver/route; replace the admin console's
   client-side `RoleSwitcher` with a server-session-backed role source.
   See [ADR-008](docs/adr/ADR-008-rbac-scaffolding.md).
3. **Fix the `Staking.sol` `Unstaked`-event-reuse bug** (see
   [BLOCKCHAIN.md](BLOCKCHAIN.md)) before any real funds interact with the
   contract.
4. **Move contract ownership to `MultiSig`** — currently a single EOA
   controls `mint`/treasury `deposit`/`release`.
5. **Replace mock data with real resolvers**, section by section: users,
   wallets, treasury, transactions, staking, rewards, analytics, audit
   logs, announcements — currently all UI-only mock data in
   `apps/web`/`apps/admin`'s `lib/mock*` files. Each should land with a
   real GraphQL query/mutation, per [ADR-001](docs/adr/ADR-001-graphql.md).
6. **Wire `MetricsService.incrementRequests()`/`setActiveConnections()`**
   into an actual interceptor — the Grafana "API request rate"/"Active
   connections" panels currently have no data source feeding them (see
   [OPERATIONS.md](OPERATIONS.md)).
7. **Integration test suite** — a `docker-compose`-backed test that boots
   real Postgres/Redis/a local chain and exercises the blockchain
   pipeline automatically, replacing today's manual verification (see
   [TESTING.md](TESTING.md)).
8. **Application-level rate limiting** (`@nestjs/throttler` or
   equivalent) — today's rate limiting exists only at the Nginx edge.
9. **Dependency hygiene** — triage the current `npm audit` findings, add
   Dependabot/Renovate.
10. **Third-party smart contract audit** before any mainnet deployment.

## Future

Longer-horizon, not yet scheduled:

- **Marketplace** (`apps/marketplace`) — currently a build-script-only scaffold.
- **Exchange** (`apps/exchange`) — currently a build-script-only scaffold.
- **NFT** (`apps/nft`) — currently a build-script-only scaffold.
- **Merchant** (`apps/merchant`) — currently a build-script-only scaffold.
- **Payment Gateway** (`apps/payment-gateway`) — currently a build-script-only scaffold.
- **Launchpad** (`apps/launchpad`) — currently a build-script-only scaffold.
- **Mobile** (`apps/mobile`) — currently a build-script-only scaffold.
- **Docs site** (`apps/docs`) — currently a build-script-only scaffold; could eventually be a published version of this `docs/` tree.
- **Microservice migration** — not planned in detail yet; see
  [ARCHITECTURE.md](ARCHITECTURE.md#future-expansion) for the current
  thinking (BullMQ queues are already a natural seam; split only when a
  specific module's resource needs demand it, not preemptively).
- **On-chain governance / tokenomics maturity** — see
  [TOKENOMICS.md](TOKENOMICS.md) for everything not yet defined (treasury
  allocation policy, vesting, burn strategy, governance model).

Every scaffold app above plugs into the existing Turborepo pipeline with
no monorepo config changes required the moment real code lands — see
[ADR-002](docs/adr/ADR-002-monorepo.md).
