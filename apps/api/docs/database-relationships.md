# Database Relationship Guide

## Users
- Users are the central entity for identity, authentication, and profile state.
- A user can have many roles, wallets, sessions, notifications, settings, referrals, stakings, rewards, and audit log entries.
- A user may also be represented as an administrator via the Admin table.

## Roles and permissions
- Roles are normalized as first-class entities to avoid storing permission strings on users.
- The junction table UserRole links users to roles.
- The junction table RolePermission links roles to permissions.
- This allows RBAC to be extended without changing the schema.

## Wallets and transactions
- Wallets belong to users and represent balances for different purpose types such as main, trade, and staking.
- Transactions are linked to wallets and optionally to treasury for internal accounting.
- This separation keeps financial movement auditable and supports treasury reconciliation.

## Sessions and notifications
- Sessions store login sessions and device metadata.
- Notifications are user-specific events such as system messages, referral updates, and reward notices.

## Settings
- Settings are stored as key/value pairs and can be scoped to a user.
- The unique constraint on namespace, key, and userId supports per-user configuration while keeping the table simple.

## Treasury
- Treasury is a separate ledger-like entity to track platform-level balances and operational funds.
- Transactions can be assigned to treasury entries to represent platform-level movements.

## Referrals
- Referrals use two user foreign keys: one for the referrer and one for the referred user.
- This makes the referral graph explicit and prevents ambiguous self-referential modeling.

## Staking and rewards
- Staking records are tied to a user and wallet.
- Rewards are generated from staking activity or referral activity and are linked back to the staking if applicable.

## Admins and API keys
- Admins are a role-based extension of users.
- API keys belong to admins and can be revoked or expire independently.

## Audit logs
- Audit logs capture events performed by users or admins.
- The model stores entity type, entity id, action, and optional JSON details to support traceability.
