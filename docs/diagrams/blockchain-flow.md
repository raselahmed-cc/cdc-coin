# Blockchain Flow

Kept in sync with [ARCHITECTURE.md](../../ARCHITECTURE.md#token-transfer)
and [BLOCKCHAIN.md](../../BLOCKCHAIN.md). This is the token-transfer
event pipeline — real and verified end-to-end against a live local chain
during development (Milestones 8–9).

```mermaid
sequenceDiagram
  participant Chain as CDCPlatformToken (on-chain)
  participant Listener as TransactionListenerService
  participant Q1 as blockchain-event-indexing queue
  participant Idx as EventIndexerProcessor
  participant DB as PostgreSQL
  participant Q2 as wallet-sync / token-balance-sync queues
  participant Q3 as notifications-dispatch queue

  Chain-->>Listener: Transfer(from, to, value) event
  Listener->>Q1: enqueue (jobId = txHash-logIndex)
  Q1->>Idx: process job
  Idx->>DB: upsert IndexedEvent (idempotent on txHash+logIndex)
  Idx->>Q2: enqueue wallet-sync + token-balance-sync for from & to
  Idx->>Q3: enqueue notification for recipient
  Q2-->>DB: update Wallet.nativeBalance / TokenBalance
  Q3-->>DB: create Notification row
```

Every queue retries failed jobs with exponential backoff (5 attempts,
3s base delay) — see [OPERATIONS.md](../../OPERATIONS.md#queue-workers).
Idempotency comes from two layers: the BullMQ `jobId`
(`<txHash>-<logIndex>`) prevents duplicate _jobs_, and `IndexedEvent`'s
unique constraint + `PROCESSED`-status short-circuit prevents duplicate
_side effects_ if a job is retried after partially succeeding.
