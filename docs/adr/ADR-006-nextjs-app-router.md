# ADR-006: Two separate Next.js App Router apps for user and admin surfaces

- **Date:** 2026-07-17
- **Status:** Accepted

## Context

The platform needs a customer-facing dashboard (wallet, portfolio,
staking, notifications) and an internal admin console (users, wallets,
treasury, roles/permissions, audit logs — 14 pages) with very different
audiences, permission models, and trust levels.

## Problem

Choose both a frontend framework/routing model and whether user and admin
surfaces live in one app (gated by role) or two separate apps.

## Options Considered

1. **One Next.js app, role-gated routes** — single deploy, but ships admin
   bundle code to every user session (or requires code-splitting
   discipline to avoid it), and a compromised/misconfigured route guard
   exposes admin functionality directly.
2. **Pages Router** — mature, but App Router is the actively-developed
   Next.js paradigm (server components, nested layouts, the
   `instrumentation.ts` hook this project uses for Sentry — see
   [ADR](#) in `apps/*/instrumentation.ts`) and was already the target for
   new work.
3. **Two separate Next.js App Router apps** (`apps/web`, `apps/admin`),
   each with independent deploys, ports, and Dockerfiles.

## Chosen Solution

Option 3. `apps/web` (port 3000) for the user dashboard, `apps/admin`
(port 3002) for the admin console, both Next.js 15 App Router, both built
with `output: 'standalone'` for optimized Docker images (see
[ADR-007](./ADR-007-docker-multistage.md)).

## Reasoning

- Clean blast-radius separation: an admin-app vulnerability doesn't ship
  admin code/routes into the user-facing bundle at all, rather than
  relying solely on a runtime permission check.
- Independent deploy cadence — the admin console can ship without a user
  app deploy and vice versa.
- Nginx routes by subdomain (`app.example.com` vs. `admin.example.com`),
  which maps naturally to "two apps" rather than "one app, two base
  paths" (the latter would need `basePath` config and asset-path
  surgery that wasn't worth the coupling).

## Trade-offs / Consequences

- Some duplication: both apps have near-identical `lib/hooks/use-theme.tsx`,
  Apollo Client setup, and WebSocket hook implementations today — no
  shared package extracted yet (see [ADR-002](./ADR-002-monorepo.md) on
  `packages/ui`/`packages/shared` as the intended eventual home for this).
- Two Next.js builds, two Dockerfiles, two sets of environment variables to
  keep in sync (`NEXT_PUBLIC_API_URL`, `SENTRY_DSN`, etc.).
- The admin app's role-based access control (`lib/rbac.tsx`) is
  **client-side only** today — a demo "role switcher" in the topbar, not
  backed by real authentication. See [SECURITY.md](../../SECURITY.md) for
  the honest state of this and what's required before it's production-safe.

## Future Impact

When the duplicated theme/Apollo/WebSocket hook code is extracted, it
belongs in `packages/ui` or a new `packages/web-shared` — do that
extraction rather than a third near-copy when `apps/exchange` or another
scaffold app goes live and needs the same primitives.
