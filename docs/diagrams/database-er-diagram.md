# Database ER Diagram

Kept in sync with [DATABASE.md](../../DATABASE.md) and
`apps/api/prisma/schema.prisma` — update all three together.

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

See [DATABASE.md](../../DATABASE.md) for table-by-table descriptions,
index/constraint detail, and migration history.
