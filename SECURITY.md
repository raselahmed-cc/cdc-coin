# Security

This document is written for auditors, security reviewers, and future
contributors — it states the actual current state of authentication,
authorization, and known risks plainly, including what is **not yet
safe for production use with real funds or real user data**. Treat every
item under [Known Risks](#known-risks) as a blocker for a real launch,
not a nice-to-have.

To report a vulnerability: see [Reporting](#reporting) at the end of this
document.

## Threat model

CDC Platform, once real resolvers replace today's mock data, will handle:
user credentials, session tokens, wallet addresses and balances (off-chain
ledger and on-chain-synced), staking positions, and treasury operations.
The realistic threat actors are: an unauthenticated internet attacker
against the public API/apps, a malicious or compromised admin-console
user, a compromised dependency (supply-chain), and a compromised contract
owner key (see [BLOCKCHAIN.md](BLOCKCHAIN.md#security-assumptions) for the
on-chain side of this).

## Authentication

- `AuthService.loginWithEmail` (`apps/api/src/modules/auth/auth.service.ts`)
  compares `password === user.passwordHash` — **a plaintext equality
  check, not a hash comparison.** `passwordHash` is stored and named as if
  hashed but nothing in the codebase hashes it on write (`prisma/seed.js`
  seeds it as the literal string `"changeme"`). **This must be replaced
  with a real password hash (bcrypt/argon2) and a hashing step on
  registration before any real user account is created.**
- JWTs are correctly signed (`@nestjs/jwt`, `JWT_SECRET` from environment,
  15-minute access token, 7-day refresh token) and refresh tokens are
  tracked by hash in the `Session` table, not the raw token.
- **No UI in `apps/web` or `apps/admin` calls `login`/`refresh` today** —
  there is no login page in either app. The mutations work in isolation
  (verified by test and by direct GraphQL calls) but are not reachable
  from any real user flow yet.
- The WebSocket gateway (`/events`) is the one place a JWT is actually
  _verified_ on every connection — see [API.md](API.md#websocket-events-namespace).

## Authorization / RBAC

Two independent, **not connected**, layers — full detail and reasoning in
[ADR-008](docs/adr/ADR-008-rbac-scaffolding.md):

- **API**: `JwtAuthGuard` + `RbacGuard` + `@Roles()`/`@Permissions()`
  decorators exist (`apps/api/src/modules/shared/`) but are applied to
  **zero** resolvers or controllers. Every GraphQL query/mutation and REST
  route is currently reachable by anyone, unauthenticated.
- **Admin console**: `apps/admin/lib/rbac.tsx` defines a real permission
  model (5 roles × 25 permissions) that gates UI rendering
  (`RequirePermission`, `Can`) — but the active role comes from a
  client-side `RoleSwitcher` dropdown, not a server-verified session.
  **Anyone with browser dev tools access to the admin app can grant
  themselves Super Admin.** This is acceptable for the current
  demo/development phase and is documented in the UI itself (the
  `RoleSwitcher`'s tooltip) — it is not acceptable once the admin console
  is exposed to anyone who shouldn't have full access.

**Do not treat any current access restriction (in either app, or in the
API) as a real security boundary.**

## Secret management

- Local development: `.env` (gitignored) populated from `.env.example`.
- Production: `.env.production` (gitignored), referenced by
  `docker-compose.prod.yml` via `${VAR:?required}` syntax that fails fast
  on a missing required secret (`POSTGRES_PASSWORD`, `REDIS_PASSWORD`,
  `JWT_SECRET`, `GRAFANA_ADMIN_PASSWORD`, the four `*_DOMAIN` vars) rather
  than silently starting with an insecure default.
- No secrets manager (Vault, AWS Secrets Manager, etc.) integration exists
  — `.env.production` on the host filesystem is the current mechanism.
  Acceptable for a single-host deployment; revisit before multi-host/
  orchestrated deployment.
- No secret rotation tooling or documented rotation cadence.
  [DEPLOYMENT.md](DEPLOYMENT.md) recommends rotating
  `JWT_SECRET`/`POSTGRES_PASSWORD`/`REDIS_PASSWORD`/`GRAFANA_ADMIN_PASSWORD`
  independently of this repo, but nothing enforces or schedules it.
- `nginx/certs/` and `.env.production` are gitignored; `nginx/certs/.gitkeep`
  and `nginx/certbot-www/.gitkeep` are the only tracked files in those
  paths — verify `git status` shows nothing under `nginx/certs/` besides
  `.gitkeep` before ever committing from a host that has real certs
  materialized there.

## Dependency management

- `npm audit` currently reports vulnerabilities across the workspace
  (mostly moderate, some high, transitive) — not remediated as of this
  writing. Run `npm audit` and triage before a production launch; CI's
  `validate` job runs `npm audit --audit-level=critical --omit=dev` as a
  non-blocking check today (`|| true` — it reports but doesn't fail the
  build). Consider making critical findings build-blocking once the
  current backlog is triaged.
- No automated dependency-update tooling (Dependabot/Renovate) is
  configured in `.github/`.
- `package-lock.json` is committed and `npm ci` is used in CI and
  Dockerfiles for reproducible installs.

## Network / transport security

- Helmet (`apps/api`) sets security headers app-side; strict CSP only in
  `NODE_ENV=production` (relaxed in dev so the Swagger UI's inline scripts
  work — see `apps/api/src/main.ts`).
- Both Next.js apps set the same class of headers via `next.config.ts`
  `headers()`.
- Nginx sets them again at the edge (`nginx/snippets/security-headers.conf`)
  — three independent layers, so a bypass of any one still leaves two.
- TLS termination happens at Nginx; `postgres` and `redis` are never
  exposed to the host or public network in `docker-compose.prod.yml` —
  only reachable on the internal Docker network.
- CORS allows exactly one origin (`WEB_APP_URL`) — `apps/admin` is not
  covered by the current default and would need its own origin added to
  a real allowlist (see [API.md](API.md#cors)).
- No application-level rate limiting (`@nestjs/throttler` not installed);
  rate limiting exists only at the Nginx edge in production. Anything
  hitting the API container directly (bypassing Nginx — e.g. in a
  misconfigured internal network) is unlimited.

## Blockchain-specific risks

See [BLOCKCHAIN.md](BLOCKCHAIN.md#security-assumptions) for the full
detail. Summary:

- Contract owner authority (`mint`, treasury `deposit`/`release`) sits
  behind a single EOA, not the `MultiSig` contract that exists but isn't
  wired in.
- `Staking.sol`'s reuse of the `Unstaked` event for the "add to existing
  stake" case can cause `apps/api` to incorrectly finalize an active
  staking position — a real bug, not just a documentation gap.
- No third-party contract audit has occurred.
- `apps/api` holds no private keys — it cannot sign or send transactions,
  only read chain state and listen for events. Its compromise does not
  directly enable fund movement.

## Incident response

No formal incident response plan, on-call rotation, or runbook exists yet
beyond the operational troubleshooting notes in
[OPERATIONS.md](OPERATIONS.md) and [DEPLOYMENT.md](DEPLOYMENT.md#9-troubleshooting).
At minimum, before production launch, define: who gets paged on a
Prometheus/Grafana alert (see `monitoring/prometheus/alerts.yml`), how a
suspected key/credential compromise is contained (rotate which secrets,
in what order, with what downtime), and how a suspected smart-contract
exploit is handled (there is no pause/circuit-breaker mechanism in any
deployed contract today — `CDCPlatformToken`/`Treasury`/`Staking` have no
`Pausable` extension).

## Security checklist (pre-launch)

- [ ] Hash passwords (bcrypt/argon2) — replace the plaintext comparison in `AuthService`
- [ ] Wire `login`/`refresh` into real UI in `apps/web`/`apps/admin`
- [ ] Apply `JwtAuthGuard`/`RbacGuard` to every non-public resolver/route
- [ ] Replace the admin console's client-side `RoleSwitcher` with a
      server-session-backed role source
- [ ] Move contract owner authority (`CDCPlatformToken`, `Treasury`) to `MultiSig`
- [ ] Fix the `Staking.sol` `Unstaked`-event-reuse issue (or the off-chain
      listener's handling of it)
- [ ] Add `@nestjs/throttler` (or equivalent) at the application layer,
      not just Nginx
- [ ] Extend CORS to a real allowlist covering both `apps/web` and `apps/admin` origins
- [ ] Triage and remediate the current `npm audit` findings
- [ ] Add Dependabot/Renovate
- [ ] Get contracts audited by a third party before mainnet deployment
- [ ] Define and rehearse an incident response plan

## Audit checklist (what a reviewer should check first)

1. Confirm the items in the [Security checklist](#security-checklist-pre-launch) above — this is the fastest way to find what's already known-incomplete.
2. `grep -r UseGuards apps/api/src/modules` — should return non-empty once authorization is wired; today it's empty.
3. Read `AuthService.loginWithEmail` directly — confirm password hashing is in place.
4. Check `Staking.sol`'s `stake()` for the `Unstaked`-event-reuse issue described in [BLOCKCHAIN.md](BLOCKCHAIN.md).
5. Confirm contract ownership (`owner()` on `CDCPlatformToken`/`Treasury`) is a multisig, not an EOA, before treating a deployment as production-ready.
6. Review `docker-compose.prod.yml` for any service accidentally exposed beyond Nginx.

## Known risks

Consolidated from the sections above, ranked by what would cause the most
damage if exploited today:

1. **Plaintext password comparison** — any database read access (backup
   file, misconfigured replica, SQL injection elsewhere) exposes usable
   credentials directly.
2. **No authorization enforcement anywhere in the API** — every mutation
   and query is callable by anyone once real (non-health-check) resolvers
   exist, unless guards are added first.
3. **Single-EOA contract ownership** — one compromised key controls mint
   authority and treasury funds on any real deployment.
4. **Admin console RBAC is cosmetic** — not a real barrier against anyone
   who can reach the admin app's browser session.
5. **`Staking.sol` event-reuse bug** — incorrect off-chain ledger state
   (a still-active stake marked `COMPLETED`) on legitimate user action
   (topping up a stake), not even requiring malicious intent to trigger.

## Reporting

There is no dedicated security disclosure channel configured for this
repository yet (no `security@` address, no GitHub Security Advisory
policy set up). Until one exists, open an issue marked clearly as a
security concern, or contact a repository maintainer directly — avoid
including exploit details in a public issue for anything in the
[Known Risks](#known-risks) list above until it's fixed.
