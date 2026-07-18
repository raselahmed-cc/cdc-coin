# ADR-005: BullMQ + Redis for background job processing

- **Date:** 2026-07-18
- **Status:** Accepted

## Context

The blockchain integration (Milestone 8) needs to react to on-chain events
(`Transfer`, `Staked`, `Unstaked`) without blocking the event listener, and
retry failed work (a transient Postgres outage during event indexing,
say) without losing it. See [BLOCKCHAIN.md](../../BLOCKCHAIN.md) for the
full pipeline this decision underpins.

## Problem

A naive `await`-everything-inline approach in the event listener means one
slow or failing downstream step (a DB write, an on-chain `balanceOf` call)
blocks the listener from processing the next event, and a crash mid-way
loses the event entirely with no record it needs retrying.

## Options Considered

1. **In-process async queue (no external broker)** — simplest, but doesn't
   survive a process restart; an in-flight job is lost if the API crashes.
2. **A dedicated message broker (RabbitMQ, Kafka)** — durable and
   feature-rich, but a heavier operational surface (another stateful
   service class to run, back up, and monitor) than this stage of the
   platform needs.
3. **BullMQ on Redis** — durable job queue (jobs survive a process
   restart because they live in Redis, not process memory), and Redis is
   already a dependency for session/cache use, so it adds no new
   infrastructure class.

## Chosen Solution

BullMQ via `@nestjs/bullmq`, five queues registered in
`BlockchainModule` (`blockchain-event-indexing`, `blockchain-wallet-sync`,
`blockchain-token-balance-sync`, `blockchain-reward-calculation`,
`blockchain-notifications-dispatch`), each a `WorkerHost`-based processor.
`DEFAULT_JOB_OPTIONS` in `blockchain.constants.ts` sets `attempts: 5` with
exponential backoff (`delay: 3000`) uniformly across all five.

## Reasoning

- Retry handling is a first-class BullMQ feature rather than hand-rolled
  retry loops — confirmed working under a real outage during Milestone 9
  testing (job attempts visibly retried with growing backoff against an
  unreachable Postgres).
- Redis was already required for BullMQ's own queue storage and is reused
  rather than adding a second broker technology.
- Splitting into five queues (rather than one generic queue) means a
  backlog in, say, token-balance-sync doesn't starve reward calculation —
  each has its own concurrency and failure isolation.

## Trade-offs / Consequences

- Redis now sits on the critical path for both caching _and_ durable job
  storage — a Redis outage means both degrade simultaneously (this is
  visible and monitored: `RedisHealthIndicator` feeds `/api/health/ready`,
  see [OPERATIONS.md](../../OPERATIONS.md)).
- BullMQ jobs are only as durable as the Redis persistence configuration —
  production Redis runs with `--appendonly yes` specifically because job
  durability depends on it (see `docker-compose.prod.yml`).
- Five queues means five processor classes to keep consistent (retry
  policy, failure logging) — `DEFAULT_JOB_OPTIONS` and the
  `@OnWorkerEvent('failed')` logging pattern in every processor exist to
  keep that consistent by convention, not by a shared base class today.

## Future Impact

Any new asynchronous, retry-worthy background work (e.g. a future
notification-digest job, a scheduled report) should be a new BullMQ queue
following the existing `QUEUE_NAMES`/`DEFAULT_JOB_OPTIONS` pattern in
`apps/api/src/modules/blockchain/blockchain.constants.ts` rather than a
one-off `setInterval` or inline async call.
