# ADR-004: PostgreSQL as the primary datastore

- **Date:** 2026-07-17
- **Status:** Accepted

## Context

The platform's core data (users, wallets, balances, staking positions,
transactions, treasury accounting) is relational, transactional, and
financially sensitive — correctness under concurrent writes matters more
than horizontal write throughput at this stage.

## Problem

Pick one primary datastore that supports strong consistency for
money-adjacent data, arbitrary-precision numeric types for token amounts,
and a healthy Prisma integration.

## Options Considered

1. **MongoDB** — flexible schema, but no native arbitrary-precision decimal
   type and weaker multi-document transaction guarantees for the
   relational, foreign-keyed shape this schema actually has (19 models with
   real FK relationships — see [DATABASE.md](../../DATABASE.md)).
2. **MySQL** — viable relational alternative, but weaker `NUMERIC`/`DECIMAL`
   precision ceiling and JSON column support than Postgres for the
   `Json`-typed fields already in use (`AuditLog.details`,
   `Setting.value`, `IndexedEvent.args`).
3. **PostgreSQL** — full ACID transactions, `DECIMAL(38,18)` precision
   (used for on-chain token balances, which need 18-decimal precision to
   represent wei-derived amounts exactly), native `JSONB`, and first-class
   Prisma support.

## Chosen Solution

PostgreSQL 16 (`postgres:16-alpine` in both `docker-compose.yml` and
`docker-compose.prod.yml`).

## Reasoning

- `Wallet.nativeBalance` and `TokenBalance.balance` are `Decimal(38,18)` —
  large enough for realistic token supply at wei-level precision without
  floating-point rounding error, which Postgres's `NUMERIC` type
  guarantees and IEEE-754 floats do not.
- Transactional guarantees matter directly: `RewardCalculationProcessor`
  finalizes a stake and creates a reward row in one `$transaction` (see
  [BLOCKCHAIN.md](../../BLOCKCHAIN.md)) — a partial write here would
  desync on-chain state from the ledger.
- `IndexedEvent`'s `@@unique([transactionHash, logIndex])` constraint is
  the idempotency mechanism preventing duplicate event processing on
  retry — this needs a real unique constraint enforced at the database
  level, not just application logic.

## Trade-offs / Consequences

- Vertical scaling ceiling compared to a horizontally-sharded NoSQL store
  — acceptable at current scale; revisit only if a specific table's write
  volume becomes a bottleneck (see [OPERATIONS.md](../../OPERATIONS.md)
  scaling notes).
- Requires an explicit migration for every schema change (see
  [ADR-003](./ADR-003-prisma.md)) rather than schema-on-read flexibility.

## Future Impact

Any new financial/balance field must use `Decimal` with explicit
precision, never `Float`/`Int` — see the existing `@db.Decimal(38,18)`
pattern for on-chain amounts vs. `@db.Decimal(12,2)` for USD-denominated
ledger fields as the precedent to follow.
