# Authentication Flow

Kept in sync with [ARCHITECTURE.md](../../ARCHITECTURE.md#authentication)
and [SECURITY.md](../../SECURITY.md#authentication).

_Real: the mutation resolvers, JWT issuance, session persistence._
_Not real: no UI in either Next.js app calls this yet; passwords are
compared in plaintext, not hashed._

```mermaid
sequenceDiagram
  actor U as User
  participant FE as Next.js (not yet built)
  participant R as AuthResolver
  participant S as AuthService
  participant DB as PostgreSQL

  U->>FE: enter email + password
  FE->>R: mutation login(email, password)
  R->>S: loginWithEmail(email, password)
  S->>DB: User.findUnique({ email })
  DB-->>S: user row
  S->>S: compare passwordHash (plaintext ==, not hashed)
  S->>S: sign access + refresh JWT
  S->>DB: Session.create({ tokenHash: refreshToken, ... })
  S-->>R: { accessToken, refreshToken }
  R-->>FE: JSON-encoded token pair
  FE-->>U: (no UI currently stores/uses this)
```

See [SECURITY.md](../../SECURITY.md) for why the plaintext comparison is
a pre-launch blocker, not a stylistic choice.
