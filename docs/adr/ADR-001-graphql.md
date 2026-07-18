# ADR-001: Use GraphQL instead of REST as the primary API style

- **Date:** 2026-07-17
- **Status:** Accepted

## Context

`apps/api` serves three consumers with different, evolving data needs: the
user dashboard (`apps/web`), the admin console (`apps/admin`), and
eventually the mobile app and additional vertical apps
(`apps/exchange`, `apps/marketplace`, etc. — currently scaffolds, see
[ROADMAP.md](../../ROADMAP.md)). Dashboard-style UIs are the dominant
traffic pattern: many small, differently-shaped reads composed onto one
screen (portfolio + transactions + staking + notifications on one page,
for example).

## Problem

A REST API sized for one consumer tends to either over-fetch (fixed
response shapes force the client to pull fields it doesn't need) or
multiply endpoints (one per screen's exact shape), and dashboard screens
that aggregate many resources cost N round trips under REST unless
purpose-built aggregate endpoints are added per screen.

## Options Considered

1. **REST** — familiar, simple caching semantics, but the dashboard
   over-fetch/N+1-endpoint problem above, and versioning multiple REST
   surfaces for web vs. admin vs. mobile duplicates effort.
2. **GraphQL** — one schema, clients request exactly the fields a given
   screen needs, a single request can span what would be several REST
   resources.
3. **tRPC** — excellent DX but couples client and server to the same
   TypeScript codebase/monorepo, which conflicts with a future mobile app
   and any external/partner API consumers.

## Chosen Solution

GraphQL via `@nestjs/graphql` (code-first, `autoSchemaFile: true`) on
Apollo Server, exposed at `/graphql`. NestJS resolvers live beside each
feature module (`auth.resolver.ts`, `users.resolver.ts`, etc.).

## Reasoning

- Reduces the number of round trips a dashboard screen needs.
- Flexible queries mean web, admin, and future mobile clients share one
  schema without three sets of REST endpoints to keep in sync.
- Easier to extend incrementally — new fields on an existing type don't
  break existing queries the way reshaping a REST response does.

## Trade-offs / Consequences

- Increased server complexity: resolver-level authorization is easy to
  forget (see [SECURITY.md](../../SECURITY.md) — the RBAC guards exist but
  are not yet applied to any resolver, which is exactly the failure mode
  GraphQL's flexibility makes easier to introduce).
- Requires schema governance as the platform grows past the current
  health-check-shaped queries into real domain data — no schema linting or
  breaking-change detection is in place yet.
- N+1 query risk once resolvers start walking relations (no DataLoader is
  wired in yet — today's resolvers are flat health checks with no
  relational fan-out).
- REST is still used for `/api/health*` and `/metrics` (see
  [API.md](../../API.md)) — those are polled by infrastructure (Docker
  healthchecks, Prometheus), where GraphQL's request envelope is pure
  overhead.

## Future Impact

Any new domain feature (portfolio, transactions, staking, rewards — today
served from mock data in `apps/web`/`apps/admin`, see
[ROADMAP.md](../../ROADMAP.md)) should be exposed as GraphQL fields on the
existing schema rather than new REST routes, to keep the "one schema for
all clients" property intact. Before the schema grows much further, add
resolver-level `@UseGuards(JwtAuthGuard, RbacGuard)` as a matter of course
(see [ADR-008](./ADR-008-rbac-scaffolding.md)) and consider DataLoader once
resolvers start returning relations.
