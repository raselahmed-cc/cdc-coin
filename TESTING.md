# Testing

This documents what test coverage actually exists today, run via
`npm run test` (Turborepo fans it out to every workspace that has a `test`
script). **Test coverage is currently thin** — this section is written to
make that gap visible, not to overstate it.

## What exists

| Layer    | Location                                         | Framework            | What it covers                                                                                                                                                            |
| -------- | ------------------------------------------------ | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit     | `apps/api/src/main.test.ts`                      | Jest + ts-jest       | Confirms `main.ts` imports without throwing — a smoke test, not a behavior test                                                                                           |
| Unit     | `apps/api/src/modules/auth/auth.service.test.ts` | Jest + ts-jest       | `AuthService.loginWithEmail` — valid credentials issue a token pair; invalid credentials reject. `PrismaService`/`JwtService` are mocked (`jest.fn()`), no real database. |
| Contract | `apps/contracts/test/contracts.test.ts`          | Hardhat + Mocha/Chai | `CDCPlatformToken` deploys and mints the full initial supply to the deployer; `Treasury`/`Staking` deploy and reference the correct token address                         |

**That's the complete list.** There are no tests for: `apps/web`, `apps/admin`,
the RBAC guards, any GraphQL resolver beyond what's exercised indirectly
by `main.test.ts` booting the module tree, any BullMQ processor, the
`TransactionListenerService`, or any health indicator.

## Unit tests

Run: `npm run test --workspace=@cdc-platform/api` (or `cd apps/api && npm
run test`). Jest config (`apps/api/jest.config.js`) has no coverage
threshold configured — `npm run test` does not measure or enforce
coverage today.

## Integration tests

None. No test spins up a real Postgres/Redis and exercises a resolver or
processor against them. The blockchain module's integration behavior
(listener → BullMQ → Prisma → notification) was verified **manually**
during Milestone 8/9 development — a real local Hardhat chain, a real
`redis-memory-server` instance, and manual on-chain transactions, with
results inspected via logs and direct GraphQL/REST calls — not as an
automated, repeatable test suite. That manual verification is not
committed anywhere as a runnable test; turning it into one (a
`docker-compose`-backed integration test that boots Postgres + Redis +
a Hardhat node and exercises the full event pipeline) is the highest-value
testing gap to close next — see [ROADMAP.md](ROADMAP.md).

## End-to-end tests

None. No Playwright/Cypress/similar setup exists for `apps/web` or
`apps/admin`. Given most dashboard data is currently mock data (see
[ARCHITECTURE.md](ARCHITECTURE.md#data-flow)), an E2E suite today would
mostly be testing static UI rendering rather than real user flows — worth
prioritizing once real resolvers back more of the dashboards, so E2E
coverage tests actual integration rather than mocks.

## Contract tests

`apps/contracts/test/contracts.test.ts`, run via `npx hardhat test`
(wired as `npm run test --workspace=@cdc-platform/contracts`). Covers
deployment and initial-state assertions for `CDCPlatformToken`, `Treasury`,
`Staking` only — no test exercises `stake()`/`unstake()`/`pendingReward()`
behavior, reward accrual over time, `MultiSig`, `Timelock`, or `Vesting`
at all. Given the `Staking.sol` event-reuse issue documented in
[BLOCKCHAIN.md](BLOCKCHAIN.md), adding a test that stakes, tops up, and
asserts the emitted event sequence would have caught it — a good first
addition.

`hardhat-gas-reporter` runs automatically with `hardhat test` and prints a
gas table (see [BLOCKCHAIN.md](BLOCKCHAIN.md#gas-optimization)) —
informational only, not a pass/fail gate.

## Coverage goals

No coverage thresholds are enforced anywhere in this repo today (no
`--coverage` flag wired into CI, no Codecov/similar integration). As a
goal to work toward, not a currently-enforced gate:

- **API business logic** (services, processors, guards once applied):
  aim for meaningful unit coverage of branching logic — auth, RBAC once
  wired, each BullMQ processor's success/failure paths.
- **Contracts**: every external/public function should have at least one
  happy-path and one revert-path test before any real deployment.
- **Frontend**: prioritize the components with real logic (RBAC gating,
  the DataTable's filter/sort/paginate/export logic in `apps/admin`) over
  presentational components.

## Testing commands

```bash
# Everything, via Turborepo (root)
npm run test

# Per workspace
npm run test --workspace=@cdc-platform/api
npm run test --workspace=@cdc-platform/contracts

# Watch mode (API only, not wired as an npm script - run jest directly)
cd apps/api && npx jest --watch
```

## CI validation

`.github/workflows/ci.yml`'s `validate` job runs `npm ci`, `npm run
build`, `npm run lint`, `npm run test` on every push and pull request
against `main`. A separate `docker-build` job (matrix over `api`/`web`/
`admin`) builds each production Dockerfile for real on every push — this
is currently the only place the Docker images are build-verified at all
(see [ADR-007](docs/adr/ADR-007-docker-multistage.md)). Neither job runs
against a live Postgres/Redis/chain — see
[Integration tests](#integration-tests) above for why that gap matters
and what closing it would look like.
