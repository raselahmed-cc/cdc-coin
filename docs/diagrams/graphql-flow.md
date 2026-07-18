# GraphQL Flow

Kept in sync with [ARCHITECTURE.md](../../ARCHITECTURE.md#graphql) and
[API.md](../../API.md#graphql).

Request path for the one query dashboards actually call today
(`SYSTEM_STATUS_QUERY`) vs. the mock-data path everything else still
takes:

```mermaid
sequenceDiagram
  participant FE as apps/web or apps/admin
  participant Apollo as Apollo Client
  participant GQL as POST /graphql
  participant Resolver as e.g. BlockchainResolver
  participant Svc as e.g. ChainProviderService
  participant Ext as Postgres / chain RPC

  FE->>Apollo: useQuery(SYSTEM_STATUS_QUERY)
  Apollo->>GQL: POST { query: "{ authHealth usersHealth notificationsHealth chainHealth }" }
  GQL->>Resolver: route to each field's resolver
  Resolver->>Svc: e.g. verifyConnection()
  Svc->>Ext: real check (or static string for the *Health stubs)
  Ext-->>Svc: result
  Svc-->>Resolver: status string
  Resolver-->>GQL: field value
  GQL-->>Apollo: { data: { ... } }
  Apollo-->>FE: cached (cache-and-network) + rendered

  Note over FE,Ext: Every other dashboard section (portfolio, users,<br/>wallets, treasury, transactions, staking, etc.)<br/>reads apps/*/lib/mock*/mock-data.ts directly -<br/>no GraphQL round trip, because the resolver<br/>doesn't exist yet. See ARCHITECTURE.md Data Flow.
```

No `DataLoader` or resolver-level authorization is in place yet — see
[API.md](../../API.md) and [SECURITY.md](../../SECURITY.md) for what that
means once resolvers start returning relations/user-owned data.
