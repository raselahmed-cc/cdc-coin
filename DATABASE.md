# Database

Source of truth: `apps/api/prisma/schema.prisma`. This document must be
updated in the same commit as any schema change — see the Documentation
Rules in [CONTRIBUTING.md](CONTRIBUTING.md).

- **Engine**: PostgreSQL 16 ([ADR-004](docs/adr/ADR-004-postgresql.md))
- **Access layer**: Prisma ([ADR-003](docs/adr/ADR-003-prisma.md)), via
  the `@Global` `PrismaModule` / `PrismaService` in `apps/api`
- **19 models**, 2 migrations applied so far

## ER Diagram

```mermaid
erDiagram
  User ||--o{ UserRole : has
  User ||--o{ Wallet : owns
  User ||--o{ Session : has
  User ||--o{ Notification : receives
  User ||--o{ Setting : has
  User ||--o{ Referral : "refers (as referrer)"
  User ||--o{ Referral : "is referred (as referred)"
  User ||--o{ Staking : stakes
  User ||--o{ Reward : earns
  User ||--o{ AuditLog : "acts (as user)"
  User ||--o| Admin : "may be"

  Role ||--o{ UserRole : "assigned via"
  Role ||--o{ RolePermission : "granted via"
  Permission ||--o{ RolePermission : "granted via"

  Wallet ||--o{ Transaction : has
  Wallet ||--o{ Staking : funds
  Wallet ||--o{ TokenBalance : has

  Staking ||--o{ Reward : produces

  Treasury ||--o{ Transaction : records

  Admin ||--o{ ApiKey : owns
  Admin ||--o{ AuditLog : "acts (as admin)"

  User {
    string id PK
    string email UK
    string username UK
    string passwordHash
    boolean isActive
    datetime emailVerifiedAt
    datetime lastLoginAt
  }
  Role {
    string id PK
    RoleName name UK
    string slug UK
  }
  Permission {
    string id PK
    string name UK
    string slug UK
    PermissionAction action
  }
  UserRole {
    string id PK
    string userId FK
    string roleId FK
  }
  RolePermission {
    string id PK
    string roleId FK
    string permissionId FK
  }
  Wallet {
    string id PK
    string userId FK
    WalletType type
    string address UK
    decimal balance "12,2 - off-chain USD ledger"
    decimal nativeBalance "38,18 - on-chain native coin"
    bigint lastSyncedBlock
  }
  TokenBalance {
    string id PK
    string walletId FK
    string tokenAddress
    decimal balance "38,18"
    bigint blockNumber
  }
  IndexedEvent {
    string id PK
    string network
    string contractAddress
    string eventName
    bigint blockNumber
    string transactionHash UK "compound with logIndex"
    int logIndex UK "compound with transactionHash"
    json args
    ChainEventStatus status
  }
  Session {
    string id PK
    string userId FK
    string tokenHash UK
    SessionStatus status
    datetime expiresAt
  }
  Notification {
    string id PK
    string userId FK
    string title
    string message
    NotificationType type
    boolean isRead
  }
  AuditLog {
    string id PK
    string actorUserId FK
    string actorAdminId FK
    string entityType
    string entityId
    string action
    json details
  }
  Setting {
    string id PK
    string namespace
    string key
    json value
    string userId FK "nullable - null = global setting"
  }
  Treasury {
    string id PK
    string name
    decimal balance "12,2"
  }
  Referral {
    string id PK
    string referrerUserId FK
    string referredUserId FK
    ReferralStatus status
    decimal rewardAmount
  }
  Staking {
    string id PK
    string userId FK
    string walletId FK
    decimal amount "12,2"
    StakingStatus status
    decimal rewardRate
  }
  Reward {
    string id PK
    string userId FK
    string stakingId FK "nullable"
    RewardType type
    decimal amount
    string status
  }
  Transaction {
    string id PK
    string walletId FK
    string treasuryId FK "nullable"
    TransactionType type
    TransactionStatus status
    decimal amount
    json metadata
  }
  Admin {
    string id PK
    string userId FK UK
    AdminRole role
  }
  ApiKey {
    string id PK
    string adminId FK
    string keyHash UK
    string prefix
    datetime expiresAt
    datetime revokedAt
  }
```

## Table Descriptions

### Identity & RBAC

| Model                                                 | Purpose                                                                                                                                           |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `User`                                                | Platform account. `passwordHash` is compared with plain equality today, **not hashed** — see [SECURITY.md](SECURITY.md).                          |
| `Role` / `Permission` / `UserRole` / `RolePermission` | A real many-to-many RBAC schema at the data layer. Not currently enforced by any API guard — see [ADR-008](docs/adr/ADR-008-rbac-scaffolding.md). |
| `Session`                                             | Refresh-token record (`tokenHash`, not the raw token) issued by `AuthService`. Nothing currently reads/revokes sessions outside of creation.      |
| `Admin` / `ApiKey`                                    | Elevated-privilege accounts and their API keys (hashed, prefixed for identification without exposing the key).                                    |

### Wallets & on-chain state

| Model          | Purpose                                                                                                                                                                                                                                                                                                                                                                                                                       |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Wallet`       | One row per user wallet. `balance` (12,2) is an off-chain USD-denominated ledger figure (seed data), separate from `nativeBalance` (38,18) which is the real on-chain native-coin balance kept in sync by `WalletSyncProcessor`. `address` must be a real `0x...` address for chain-sync jobs to match it — seed data uses placeholder strings like `wallet-super-admin` that intentionally won't match any on-chain address. |
| `TokenBalance` | Per-wallet, per-ERC20-token balance, kept in sync by `TokenBalanceSyncProcessor`. Unique on `(walletId, tokenAddress)`.                                                                                                                                                                                                                                                                                                       |
| `IndexedEvent` | The blockchain event ledger. Unique on `(transactionHash, logIndex)` — this is the idempotency mechanism that makes event processing safe to retry (see [BLOCKCHAIN.md](BLOCKCHAIN.md)).                                                                                                                                                                                                                                      |

### Staking, rewards, treasury, transactions

| Model         | Purpose                                                                                                                                                                                                                                                                         |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Staking`     | One row per stake position. `status` moves PENDING → ACTIVE → COMPLETED (or CANCELLED); `RewardCalculationProcessor` flips ACTIVE → COMPLETED on a confirmed `Unstaked` event.                                                                                                  |
| `Reward`      | Reward records, linked to a `Staking` row when applicable. `status` is a free-form `String` (not an enum) — currently `"PENDING"`/`"COMPLETED"` by convention, not a database constraint.                                                                                       |
| `Treasury`    | Named treasury accounts (seed data: one `"Platform Treasury"` row). No live on-chain sync to the `Treasury.sol` contract yet — this table and that contract are not currently connected.                                                                                        |
| `Transaction` | Off-chain ledger transaction record (deposits, withdrawals, transfers, staking/referral rewards, fees). Distinct from `IndexedEvent`, which is the on-chain event log — nothing currently bridges the two (an indexed on-chain `Transfer` does not create a `Transaction` row). |
| `Referral`    | Referral relationship + reward tracking between two `User`s.                                                                                                                                                                                                                    |

### Operational

| Model          | Purpose                                                                                                                                                                                                                                                                                     |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Notification` | User-facing notifications. Written by `NotificationsDispatchProcessor` for chain events, and by seed data. Read by `apps/web`'s notification UI is currently mock-data-driven, not this table — see [ARCHITECTURE.md](ARCHITECTURE.md#data-flow).                                           |
| `AuditLog`     | Generic actor/entity/action audit trail, actor can be a `User` or `Admin` (nullable FKs with `onDelete: SetNull` so history survives account deletion).                                                                                                                                     |
| `Setting`      | Generic namespaced key/value store (`Json` value), scoped per-user or global (`userId: null`). Doubles as the blockchain listener's own state store — `ChainSyncStateService` persists `lastProcessedBlock` per network here under `namespace: "blockchain"` rather than a dedicated table. |

## Relationships

- **One-to-many**: `User → Wallet/Session/Notification/Setting/Staking/Reward`, `Wallet → Transaction/Staking/TokenBalance`, `Staking → Reward`, `Treasury → Transaction`, `Admin → ApiKey`.
- **Many-to-many** (via join tables): `User ↔ Role` (through `UserRole`), `Role ↔ Permission` (through `RolePermission`).
- **Self-referential via two FKs on one model**: `Referral` links two `User`s (`referrerUserId`, `referredUserId`) with two distinctly-named Prisma relations (`ReferrerUser`, `ReferredUser`) on the same model.
- **One-to-one**: `User ↔ Admin`.
- **Nullable FK, `SetNull` on delete**: `Reward.stakingId`, `Transaction.treasuryId`, `AuditLog.actorUserId`/`actorAdminId` — these relationships are optional and deleting the parent doesn't cascade-delete the history row.
- **Cascade on delete**: everything hanging off `User`/`Wallet`/`Admin`/`Role`/`Permission`/`Staking` uses `onDelete: Cascade` — deleting a user deletes their wallets, sessions, notifications, etc.

## Indexes & Constraints

- **Unique constraints**: `User.email`, `User.username`, `Role.name`, `Role.slug`, `Permission.name`, `Permission.slug`, `Wallet.address`, `Session.tokenHash`, `Admin.userId`, `ApiKey.keyHash`, plus compound uniques: `UserRole(userId, roleId)`, `RolePermission(roleId, permissionId)`, `Referral(referrerUserId, referredUserId)`, `Setting(namespace, key, userId)`, `TokenBalance(walletId, tokenAddress)`, `IndexedEvent(transactionHash, logIndex)`.
- **Explicit secondary indexes**: `IndexedEvent(eventName)`, `IndexedEvent(blockNumber)` — both support the query patterns the blockchain module actually runs (filter by event type, range-scan by block).
- **Decimal precision**: `12,2` for USD-denominated ledger fields (`Wallet.balance`, `Treasury.balance`, `Staking.amount`, `Transaction.amount`, `Referral.rewardAmount`), `38,18` for on-chain wei-derived amounts (`Wallet.nativeBalance`, `TokenBalance.balance`) — see [ADR-004](docs/adr/ADR-004-postgresql.md) on why these differ.
- **No database-level check constraints or triggers** beyond what Prisma generates from the schema above (FKs, uniques, defaults) — validation of anything else (state-machine transitions on `Staking.status`, for example) happens in application code, not the database.

## Migration History

| Migration                              | What it added                                                                                                                                                                   |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `20260718000000_milestone3_schema`     | The full initial schema: identity/RBAC, wallets, sessions, notifications, audit log, settings, treasury, referrals, staking, rewards, transactions, admin/API keys.             |
| `20260718070000_milestone8_blockchain` | `ChainEventStatus` enum, `TokenBalance` and `IndexedEvent` models, and `nativeBalance`/`lastSyncedAt`/`lastSyncedBlock` columns on `Wallet` — the blockchain integration layer. |

Generate new migrations with `npm run prisma:migrate --workspace=@cdc-platform/api`
(needs a reachable Postgres). If a shadow database isn't available,
`prisma migrate diff --from-migrations prisma/migrations
--to-schema-datamodel prisma/schema.prisma --script` produces the SQL
without connecting to a live database — this is how the Milestone 8
migration above was actually generated in this project's development
environment. That command requires `prisma/migrations/migration_lock.toml`
to exist (it does, pinned to `provider = "postgresql"`).

## Performance Notes

- No read replicas, connection pooler (PgBouncer), or query result caching
  in front of Postgres today — `PrismaService` connects directly. Revisit
  if `apps/api`'s connection count becomes a bottleneck (see
  [OPERATIONS.md](OPERATIONS.md#scaling)).
- Mock data volumes used for UI development (`apps/admin`'s seeded-random
  datasets: 56 users, 48 wallets, 64 transactions, etc.) are **not**
  reflected in the real database — they're generated client-side in
  `apps/admin/lib/mock/*.ts` and never persisted. Real data volume at this
  stage is whatever `prisma/seed.js` inserts (two users, one treasury row).
- `IndexedEvent` is the highest-write-volume table once the blockchain
  listener is live against a busy chain — its two indexes
  (`eventName`, `blockNumber`) are deliberately minimal; add a composite
  index only if a specific slow query is observed (`EXPLAIN ANALYZE`
  first, don't guess).
