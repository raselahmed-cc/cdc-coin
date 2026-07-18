# Staking Flow

Kept in sync with [ARCHITECTURE.md](../../ARCHITECTURE.md#staking) and
[BLOCKCHAIN.md](../../BLOCKCHAIN.md).

_Real: `Staking.sol`'s `stake()`, the on-chain event capture, and
event-triggered reward-calculation enqueue._
_Not real: the admin/web UI's "Stake" buttons update local component
state only — they do not call the contract or any backend mutation._

```mermaid
sequenceDiagram
  actor U as User (via wallet/script, not app UI)
  participant Chain as Staking.sol
  participant Listener as TransactionListenerService
  participant Idx as EventIndexerProcessor
  participant RQ as reward-calculation queue
  participant RP as RewardCalculationProcessor
  participant DB as PostgreSQL

  U->>Chain: stake(amount)
  Chain-->>Listener: Staked(user, amount) event
  Listener->>Idx: enqueue + index event
  Idx->>RQ: enqueue calculate-reward { address }
  RQ->>RP: process job
  RP->>Chain: pendingReward(address) [live read]
  RP->>DB: upsert Reward (status PENDING)
  Idx-->>DB: (via notifications-dispatch) create "Stake confirmed" Notification
```

**Known risk**: `Staking.sol` reuses the `Unstaked` event to represent
"accrued reward folded into a stake top-up," which is indistinguishable
from a real unstake to this listener — see
[BLOCKCHAIN.md](../../BLOCKCHAIN.md#staking) for the full explanation and
why it can incorrectly mark an active `Staking` row `COMPLETED`.

A separate `RewardCalculationScheduler` (`@Cron`, every 10 minutes) also
enqueues `calculate-reward` for every `Staking` row with `status: ACTIVE`,
independent of on-chain events — see
[OPERATIONS.md](../../OPERATIONS.md#queue-workers).
