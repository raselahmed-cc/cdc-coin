# Tokenomics

This document distinguishes what's **actually encoded in the deployed
contracts** from what's only shown as illustrative mock data in the
dashboards, and flags what isn't defined anywhere yet. Treat any figure
not sourced to a specific contract or line of code below as **not real**
— several of the sections the platform's documentation template calls for
(treasury allocation split, vesting schedule, liquidity allocation, burn
strategy, governance model) have no implementation behind them today and
are marked as such rather than filled in with invented numbers.

## Maximum Supply

Set at deployment, immutably, by `CDCPlatformToken`'s constructor
argument (`scripts/deploy.ts` currently passes
`1_000_000_000n * 10n ** 18n` — **1,000,000,000 CDC**, 18 decimals). There
is no separate "max supply" above the initial mint — `maxSupply` in the
contract _is_ whatever value is passed at deploy time, and `mint()` can
never push total supply past it:

```solidity
function mint(address to, uint256 amount) external onlyOwner {
    require(totalSupply() + amount <= maxSupply, 'exceeds-max-supply');
    _mint(to, amount);
}
```

No contract has been deployed to a real network yet (see
[BLOCKCHAIN.md](BLOCKCHAIN.md#deployment-addresses)), so 1,000,000,000 CDC
is the max supply _if deployed with the current script unmodified_ — not
a live figure.

## Circulating Supply

Not tracked anywhere. The full `initialSupply` mints to the deployer
address at construction; there is no vesting/lockup contract wired into
the deployment (see [Vesting Schedule](#vesting-schedule) below), so
"circulating" and "total minted" would be identical on day one of a real
deployment. No mechanism exists today to distinguish locked/vesting supply
from freely-circulating supply on-chain.

## Treasury Allocation

**Not defined.** `Treasury.sol` is a single deposit/release contract with
no allocation logic, percentages, or category buckets — it holds whatever
the owner deposits and releases whatever the owner authorizes, with no
on-chain record of _why_. `apps/api`'s `Treasury` database model (see
[DATABASE.md](DATABASE.md)) similarly has no allocation schema, just a
`balance`/`currency` pair. `apps/admin`'s Treasury page displays an
allocation breakdown (Operating wallet, Cold reserve, ETH reserve, Yield
vaults, Insurance fund) — **this is mock data**
(`apps/admin/lib/mock/treasury.ts`) for UI development, not a real,
enforced allocation.

## Vesting Schedule

`Vesting.sol` implements linear per-beneficiary vesting
(`createSchedule(beneficiary, amount, start, duration)`, releasable amount
= `totalAmount * elapsed / duration`) but is **not deployed** by
`scripts/deploy.ts` and no schedule has ever been created — see
[BLOCKCHAIN.md](BLOCKCHAIN.md#smart-contracts). There is no team, investor,
or advisor vesting schedule defined anywhere in this repository.

## Liquidity Allocation

**Not defined.** No DEX listing, liquidity pool contract, or liquidity
allocation logic exists in this codebase.

## Burn Strategy

**Not implemented.** `CDCPlatformToken` inherits OpenZeppelin's standard
`ERC20` — no `burn()`/`burnFrom()` function is exposed (OpenZeppelin's
`ERC20Burnable` extension is not used), and no burn strategy (transaction
fee burn, buyback-and-burn, etc.) exists in any contract.

## Reward Distribution

The one real, implemented mechanism: `Staking.sol`'s linear reward
formula —

```solidity
function pendingReward(address user) public view returns (uint256) {
    Stake storage stakeData = stakes[user];
    if (!stakeData.active) return 0;
    uint256 elapsed = block.timestamp - stakeData.startTime;
    return (stakeData.amount * rewardRate * elapsed) / 1e18;
}
```

`rewardRate` is a constructor argument, set once at deployment and
immutable thereafter — there is no on-chain mechanism to adjust it after
deployment (no owner-settable rate, no per-pool configuration; this is a
**single pool** contract, not the multi-pool system the admin dashboard's
mock data implies — see below). `scripts/deploy.ts` currently passes
`1000n`, which is an **untuned placeholder** carried over from initial
scaffolding, not a value chosen to hit any target APY. Before any real
deployment, `rewardRate` must be deliberately chosen: work backward from a
target APY using the formula above (reward for staking `amount` over one
year ≈ `amount * rewardRate * 31,536,000 / 1e18`) and record the reasoning
here.

`apps/api`'s `RewardCalculationProcessor` reads this value live via
`pendingReward()` for accrual estimates and finalizes exact payouts from
the confirmed `Unstaked` event's `reward` argument on unstake — see
[BLOCKCHAIN.md](BLOCKCHAIN.md#contract-interactions).

`apps/admin`'s Staking/Rewards pages show multiple named pools ("CDC
Core" 18.4% APY, "Treasury Boost" 12.2%, "Genesis Vault" 24.1%, etc.) —
**this is entirely mock data** (`apps/admin/lib/mock/staking.ts`). The
deployed contract supports exactly one pool with one reward rate; multi-
pool staking is a UI-only concept today, not a contract capability.

## Governance Model

**Not implemented.** No governance token extension (no `ERC20Votes`), no
on-chain proposal/voting contract, no DAO. `MultiSig.sol` exists (N-of-M
transaction execution) but is not deployed or wired to anything — it's
the closest primitive in this repo to shared control, and the natural
first step toward decentralizing `CDCPlatformToken`/`Treasury` ownership
away from a single EOA (see [BLOCKCHAIN.md](BLOCKCHAIN.md#security-assumptions)),
but it is not currently governance in the DAO/voting sense.

## Economic assumptions

Because most of the above is unimplemented, there is no validated
economic model to state assumptions about yet (no target inflation rate,
no assumed staking participation rate, no treasury runway model beyond
`apps/admin`'s illustrative mock "42 months" figure). Before a real
deployment, this section needs real content: a chosen `rewardRate` and
its resulting APY at assumed participation levels, a real treasury
allocation policy enforced by (at minimum) `MultiSig` rather than a single
owner key, and a decision on whether vesting/lockups apply to any portion
of the initial mint.

## Summary: real vs. illustrative

| Claim                                                                    | Status                                                                         |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------ |
| Max supply = 1,000,000,000 CDC, 18 decimals                              | Real (deploy script parameter)                                                 |
| Single-pool linear staking reward, `rewardRate` immutable per deployment | Real (contract)                                                                |
| Multiple named staking pools with distinct APYs                          | **Mock UI data only**                                                          |
| Treasury allocation across operating/reserve/yield buckets               | **Mock UI data only**                                                          |
| Vesting schedules for team/investors                                     | **Not implemented, not deployed**                                              |
| Token burn mechanism                                                     | **Not implemented**                                                            |
| On-chain governance / voting                                             | **Not implemented**                                                            |
| Multisig-controlled treasury/mint authority                              | **Contract exists, not deployed or wired in** — currently single-EOA `Ownable` |
