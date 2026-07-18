# Treasury Flow

Kept in sync with [BLOCKCHAIN.md](../../BLOCKCHAIN.md#treasury) and
[DATABASE.md](../../DATABASE.md). Unlike the other flow diagrams in this
directory, this one documents an **absence** — there is currently no
connected, end-to-end treasury flow, and that gap is worth diagramming
explicitly so it isn't assumed to exist.

```mermaid
graph LR
  subgraph OnChain["On-chain (apps/contracts)"]
    TreasuryContract["Treasury.sol<br/>deposit() / release()<br/>owner-only (single EOA)"]
  end

  subgraph OffChain["Off-chain (apps/api)"]
    TreasuryModel[("Treasury table<br/>name, balance, currency")]
    TransactionModel[("Transaction table<br/>treasuryId FK, nullable")]
  end

  subgraph UI["apps/admin"]
    TreasuryPage["Treasury page<br/>allocation chart, accounts table"]
  end

  TreasuryContract -.->|"no listener subscribes to<br/>FundsDeposited / FundsReleased"| TreasuryModel
  TreasuryModel --> TransactionModel
  TreasuryPage -.->|"reads mock data, not TreasuryModel"| TreasuryModel

  style TreasuryContract stroke-dasharray: 5 5
  style TreasuryModel stroke-dasharray: 5 5
```

Dashed lines mark connections that **don't exist yet**:

- `Treasury.sol` emits `FundsDeposited`/`FundsReleased`, but
  `TransactionListenerService` doesn't watch this contract at all today
  (only `CDCPlatformToken` and `Staking` — see
  [BLOCKCHAIN.md](../../BLOCKCHAIN.md#contract-interactions)).
- The `Treasury` Prisma model's `balance` is seed data
  (`prisma/seed.js` inserts one `"Platform Treasury"` row with `balance:
500000`), not synced from anything on-chain.
- `apps/admin`'s Treasury page displays an allocation breakdown across
  named buckets (operating, cold reserve, yield vaults, etc.) — entirely
  mock data (`apps/admin/lib/mock/treasury.ts`), not read from the
  `Treasury` table at all.

See [TOKENOMICS.md](../../TOKENOMICS.md#treasury-allocation) for the
allocation-policy gap this feeds into, and
[ROADMAP.md](../../ROADMAP.md) for where closing this loop is
prioritized.
