# CDC Platform Database Design

## ER Diagram

```mermaid
flowchart TD
  User --> UserRole
  Role --> UserRole
  Role --> RolePermission
  Permission --> RolePermission

  User --> Wallet
  Wallet --> Transaction
  Treasury --> Transaction

  User --> Session
  User --> Notification
  User --> Setting
  User --> Referral
  User --> Staking
  User --> Reward
  User --> Admin
  Admin --> ApiKey
  Admin --> AuditLog
  User --> AuditLog

  Wallet --> Staking
  Staking --> Reward
```

## Relationship Summary

- User to UserRole: one-to-many, each user can have many roles.
- Role to UserRole: one-to-many, each role can be assigned to many users.
- Role to RolePermission: one-to-many, each role can grant many permissions.
- Permission to RolePermission: one-to-many, each permission can be attached to many roles.
- User to Wallet: one-to-many, one user can hold many wallets.
- Wallet to Transaction: one-to-many, each wallet can receive many transactions.
- Treasury to Transaction: one-to-many, treasury can log many transactions.
- User to Session: one-to-many, one user can have many active sessions.
- User to Notification: one-to-many, one user can have many notifications.
- User to Setting: one-to-many, user-specific settings are stored per user.
- User to Referral: one-to-many in both directions, a user can refer many others and be referred by many others.
- User to Staking: one-to-many, a user can open many stakes.
- Wallet to Staking: many stakings can reference one wallet.
- Staking to Reward: one-to-many, each staking can generate many rewards.
- User to Reward: one-to-many, each user can receive many rewards.
- User to Admin: one-to-one, a user can optionally be an administrator.
- Admin to ApiKey: one-to-many, an admin can generate many API keys.
- Admin and User to AuditLog: one-to-many, audit events can be attributed to users or admins.
