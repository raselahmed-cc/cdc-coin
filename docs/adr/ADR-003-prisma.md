# ADR-003: Prisma as the ORM

- **Date:** 2026-07-17
- **Status:** Accepted

## Context

`apps/api` needs typed database access for a schema that already spans 19
models (users, RBAC, wallets, staking, rewards, transactions, treasury,
audit logs, on-chain event indexing — see [DATABASE.md](../../DATABASE.md))
and will keep growing as scaffolded apps go live.

## Problem

Hand-written SQL or a lighter query builder (Knex, Kysely) gives more
control but no compile-time guarantee that a query matches the schema, and
no generated migration history — both matter for a schema this actively
evolving (two migrations already: initial schema, then the blockchain
integration models in Milestone 8).

## Options Considered

1. **Raw SQL / query builder (Knex/Kysely)** — full control, minimal
   abstraction, but no auto-generated types and manual migration
   authorship for every change.
2. **TypeORM** — decorator-based entities colocated with NestJS classes,
   mature but historically inconsistent migration-generation behavior.
3. **Prisma** — schema-first (`schema.prisma` as the single source of
   truth), generates a fully-typed client and migration SQL from schema
   diffs.

## Chosen Solution

Prisma, with `schema.prisma` at `apps/api/prisma/schema.prisma` as the
canonical schema definition, `PrismaService` (extends `PrismaClient`,
global module) as the sole DB access point, and generated migrations under
`apps/api/prisma/migrations/`.

## Reasoning

- Schema-first fits how this project actually evolves — a milestone adds a
  domain (e.g. Milestone 8 added `TokenBalance`/`IndexedEvent`), and Prisma
  generates both the client types and the migration SQL from one schema
  edit.
- Full TypeScript inference on every query removes an entire class of
  runtime error found only after deploy.
- `prisma migrate diff` can generate SQL without a live database connection
  when a shadow database isn't available (used for the Milestone 8
  migration in this project's actual development environment — see
  [DATABASE.md](../../DATABASE.md) migration history).

## Trade-offs / Consequences

- Prisma's query engine ships a native binary per platform
  (`binaryTargets` in the generator block) — the default is only the host
  platform's engine, which silently breaks `node:alpine`-based production
  containers unless `linux-musl-openssl-3.0.x` is added explicitly. This
  bit the project directly during Milestone 9's Dockerfile work and is now
  pinned; see [ADR-007](./ADR-007-docker-multistage.md).
- Prisma is heavier than a query builder for very simple queries, and its
  raw-SQL escape hatch (`$queryRaw`) is used sparingly (currently only in
  the Postgres health-check indicator).
- Complex multi-table analytical queries (e.g. future portfolio
  aggregation) may eventually need raw SQL or a read-replica/reporting
  layer Prisma isn't optimized for.

## Future Impact

Every schema change ships a migration in the same commit (never hand-edit
`migrations/` after the fact) and a corresponding update to
[DATABASE.md](../../DATABASE.md) — see the Documentation Rules in the root
`CONTRIBUTING.md`. If a shadow database isn't reachable when generating a
migration, `prisma migrate diff --from-migrations ... --to-schema-datamodel
... --script` is the documented fallback (requires `prisma/migrations/
migration_lock.toml` to exist, which it now does).
