# Blockchain

Smart contracts live in `apps/contracts` (Hardhat + Solidity 0.8.24 +
OpenZeppelin 4.9). Off-chain integration (listening, indexing, syncing)
lives in `apps/api`'s `BlockchainModule`. This document covers both
halves — see [ARCHITECTURE.md](ARCHITECTURE.md#sequence-diagrams) for how
they connect end-to-end, and [ADR-005](docs/adr/ADR-005-bullmq.md) for why
the off-chain side is queue-based.

## Smart contracts

| Contract           | File                             | Deployed by `scripts/deploy.ts`? | Purpose                                                         |
| ------------------ | -------------------------------- | -------------------------------- | --------------------------------------------------------------- |
| `CDCPlatformToken` | `contracts/CDCPlatformToken.sol` | ✅                               | ERC-20 + `ERC20Permit`, owner-mintable up to `maxSupply`        |
| `Treasury`         | `contracts/Treasury.sol`         | ✅                               | Owner-only deposit/release of the token from a treasury address |
| `Staking`          | `contracts/Staking.sol`          | ✅                               | Single-pool staking with a linear time-based reward rate        |
| `MultiSig`         | `contracts/MultiSig.sol`         | ❌ not deployed                  | N-of-M multisig transaction execution                           |
| `Timelock`         | `contracts/Timelock.sol`         | ❌ not deployed                  | Delayed operation execution (queue → wait `delay` → execute)    |
| `Vesting`          | `contracts/Vesting.sol`          | ❌ not deployed                  | Linear per-beneficiary token vesting schedules                  |

`MultiSig`, `Timelock`, and `Vesting` are written, compiled, and covered
by the Solidity compiler/type system, but **not wired into the deploy
script or referenced by `apps/api`** — they're not part of any live
system today. Don't assume treasury operations are multisig-protected or
that any vesting schedule is active until these are actually deployed and
integrated.

### CDCPlatformToken

- Standard OpenZeppelin `ERC20` + `Ownable` + `ERC20Permit` (gasless
  approvals via signature).
- `constructor(uint256 initialSupply)` mints the full `initialSupply` to
  the deployer and sets it as `maxSupply` — **there is no separate,
  larger max supply configured; deployed supply is minted supply.**
- `mint(address to, uint256 amount)` — owner-only, reverts if it would
  exceed `maxSupply`.
- Events: `Transfer(from, to, value)` (inherited from ERC20) — this is the
  event `TransactionListenerService` subscribes to.

### Staking

- `stake(uint256 amount)` — transfers `amount` tokens in via
  `safeTransferFrom`. If the caller already has an active stake, the new
  amount is added, `startTime` resets to now (accrued-but-unclaimed reward
  up to that point is folded into the amount via an `Unstaked` event with
  `reward` — see the code comment risk below), otherwise a new stake
  record opens.
- `unstake()` — pays out principal + `pendingReward()` in one transfer,
  deletes the stake record.
- `pendingReward(address user)` — view function:
  `(amount * rewardRate * elapsed) / 1e18`. `apps/api`'s
  `RewardCalculationProcessor` calls this directly for live reward
  estimates rather than reimplementing the formula off-chain — see
  [Contract interactions](#contract-interactions).
- Events: `Staked(user, amount)`, `Unstaked(user, amount, reward)`.

**Known contract-level risk**: adding to an existing stake calls
`emit Unstaked(msg.sender, amount, pending)` to represent the reward
folded into the new stake — this reuses the `Unstaked` event to mean "the
existing stake's accrued reward was rolled in," which is a different
semantic from a real unstake (funds actually leaving the contract) but is
indistinguishable to an off-chain listener watching for `Unstaked`. This
means `RewardCalculationProcessor`'s "finalize" path
(triggered by _any_ `Unstaked` event) will also fire — incorrectly —
whenever a user tops up an existing stake, marking the `Staking` row
`COMPLETED` when the position is actually still open on-chain. **This is
a real bug to fix before this flow handles real user funds** — either the
contract needs a distinct event for the top-up case, or the off-chain
listener needs to distinguish "stake still active on-chain" (query
`stakes(address).active`) before finalizing.

### Treasury

- `deposit(uint256 amount)` / `release(address to, uint256 amount)`, both
  owner-only.
- Not currently synced with `apps/api`'s `Treasury` database model — they
  are two unrelated concepts sharing a name today (see
  [DATABASE.md](DATABASE.md)).

## Deployment addresses

**No production or testnet deployment exists.** `scripts/deploy.ts`
deploys `CDCPlatformToken`, `Treasury`, and `Staking` to whatever network
Hardhat is pointed at — used so far only against a local Hardhat node
during development/testing (Milestone 8/9), never against Sepolia or
mainnet. `hardhat.config.ts` defines a `sepolia` network reading
`SEPOLIA_RPC_URL`/`PRIVATE_KEY` from the environment, but no deployment
has been recorded against it.

When a real deployment happens, record the addresses here:

| Network      | Contract | Address | Deployed | Deployer |
| ------------ | -------- | ------- | -------- | -------- |
| _(none yet)_ |          |         |          |          |

...and set `CDC_TOKEN_ADDRESS` / `STAKING_CONTRACT_ADDRESS` in
`.env.production` to match (see [DEPLOYMENT.md](DEPLOYMENT.md)).

## Contract interactions

Off-chain interactions from `apps/api` specifically:

`apps/api` never sends transactions — it only reads and listens. The
private-key/signing surface for actually calling `mint`, `deposit`,
`release`, etc. does not exist in this codebase; those are operator
actions taken directly against the contract (e.g. via a script or a
wallet), not something `apps/api` does on anyone's behalf.

- **`ChainProviderService`** (`apps/api/src/modules/blockchain/`) —
  `ethers.JsonRpcProvider` wrapping `CHAIN_RPC_URL`, plus `Contract`
  instances for the token and staking contracts built from minimal ABI
  fragments (`ERC20_ABI`, `STAKING_ABI` in `blockchain.constants.ts` —
  only the functions/events actually used, not the full contract ABI).
  Gracefully reports `disabled`/`connecting`/`connected`/`error` status
  (exposed via `chainHealth`, see [API.md](API.md)) rather than crashing
  when `CHAIN_RPC_URL` is unset or unreachable.
- **`TransactionListenerService`** — on boot: a bounded catch-up scan
  (`queryFilter('*', fromBlock, toBlock)` in 2000-block chunks) from the
  last confirmed block (persisted in the `Setting` table, see
  [DATABASE.md](DATABASE.md)) to the current head, then a live
  `contract.on('*', handler)` subscription. Catch-up and live subscription
  fail **independently** — a Postgres hiccup during catch-up doesn't
  prevent live event capture from starting (a bug found and fixed during
  Milestone 9 testing).
- **Reads, not writes**: `provider.getBalance()` (native balance),
  `token.balanceOf()`/`decimals()`/`symbol()` (token balance),
  `staking.pendingReward()` (live reward accrual) — see
  [ARCHITECTURE.md](ARCHITECTURE.md#sequence-diagrams) for the full
  event → queue → read → write pipeline.

## Events

| Contract           | Event                            | Consumed by                                                                                                                                                                                                       |
| ------------------ | -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CDCPlatformToken` | `Transfer(from, to, value)`      | `EventIndexerProcessor` → wallet-sync + token-balance-sync + notification for both `from` and `to`                                                                                                                |
| `Staking`          | `Staked(user, amount)`           | `EventIndexerProcessor` → reward-calculation (accrual) + "Stake confirmed" notification                                                                                                                           |
| `Staking`          | `Unstaked(user, amount, reward)` | `EventIndexerProcessor` → reward-calculation (finalize, using the confirmed `reward` value rather than re-querying) + "Unstake confirmed" notification — see the known risk above for why this event is ambiguous |

Every event is also written to `IndexedEvent` regardless of type, keyed by
`(transactionHash, logIndex)` for idempotent reprocessing — see
[DATABASE.md](DATABASE.md).

## Gas optimization

- Compiler optimizer enabled, 200 runs (`hardhat.config.ts`).
- Measured deployment gas (via `hardhat-gas-reporter`, `apps/contracts/test`):

  | Contract           | Avg. deployment gas | % of 60M block limit |
  | ------------------ | ------------------- | -------------------- |
  | `CDCPlatformToken` | 1,304,408           | 2.2%                 |
  | `Staking`          | 655,163             | 1.1%                 |
  | `Treasury`         | 507,237             | 0.8%                 |

- No gas optimization pass (storage packing, unchecked blocks, custom
  errors instead of `require` strings) has been done beyond the compiler
  optimizer — these contracts prioritize clarity over minimal gas at this
  stage. Revisit before mainnet deployment.

## Security assumptions

- **Owner-key custody is a single point of failure today.** `Ownable`
  gates `CDCPlatformToken.mint`, `Treasury.deposit`/`release`, and (once
  deployed) `Timelock`/`Vesting` admin functions — all to a single EOA,
  not the `MultiSig` contract (which exists but isn't wired to anything).
  Compromise of that one key compromises mint authority and treasury
  funds. **Do not deploy to mainnet with a single-EOA owner** — route
  ownership through `MultiSig` (or a battle-tested alternative like Gnosis
  Safe) first.
- `Staking.pendingReward` and the top-up-reuses-`Unstaked` issue above are
  the two concrete contract-level findings in this codebase; both should
  be resolved before real funds are at stake — see
  [SECURITY.md](SECURITY.md) for the full checklist this feeds into.
- No contracts have been audited by a third party.
- `apps/api` holds no private keys and cannot move funds — its blast
  radius if compromised is limited to reading chain state and writing to
  its own Postgres database, not to any on-chain action.

## Upgrade strategy

**None of these contracts are upgradeable** — no proxy pattern (UUPS,
Transparent Proxy), no `Initializable` base contracts. Every contract is
deployed once, immutably. A bug found post-deployment requires a new
deployment and a migration plan (pause/drain the old contract, redeploy,
redirect `apps/api`'s `CDC_TOKEN_ADDRESS`/`STAKING_CONTRACT_ADDRESS`), not
an in-place upgrade. If upgradeability becomes a requirement before
mainnet, that's a rewrite of the contract base classes, not a
configuration change — decide deliberately (and record the decision as a
new ADR) rather than defaulting into it.

## Version history

| Date       | Change                                                                                                                                                                        |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-07-17 | Initial contracts written: `CDCPlatformToken`, `Staking`, `Treasury`, `MultiSig`, `Timelock`, `Vesting` (Milestone, contracts scaffold)                                       |
| 2026-07-18 | `apps/api` blockchain integration: `ethers.js` listener, event indexing, BullMQ workers, wallet/token-balance sync, reward calculation, automatic notifications (Milestone 8) |
| 2026-07-18 | Prisma `binaryTargets` fixed for Alpine/musl Docker deployment; `TransactionListenerService` startup resilience fix (Milestone 9)                                             |

No contract source has changed since initial authorship — the "version
history" above is the off-chain integration's history, not contract
revisions.
