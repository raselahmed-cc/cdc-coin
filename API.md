# API Reference

`apps/api` (NestJS) exposes GraphQL, a few REST endpoints for
infrastructure concerns, and a WebSocket namespace for real-time push.
Base URL in development: `http://localhost:3001`.

This document lists **exactly** what's implemented today — see
[ROADMAP.md](ROADMAP.md) for planned resolvers that don't exist yet.
Update this file in the same commit as any resolver/route change.

## Routing note

`app.setGlobalPrefix('api')` in `apps/api/src/main.ts` prefixes REST
**controller** routes with `/api` (`/api/health`, `/api/health/live`,
`/api/health/ready`). GraphQL (`/graphql`) and `/metrics` are registered
directly on the underlying HTTP adapter and are **not** prefixed —
confirmed by direct testing during Milestone 9 (`GET /metrics` → 200,
`GET /api/metrics` → 404).

## Authentication

Requests are not currently authenticated by any resolver or REST route —
see [SECURITY.md](SECURITY.md) for the full gap analysis. The
infrastructure to authenticate exists and works in isolation:

- `login`/`refresh` GraphQL mutations issue real JWTs (`@nestjs/jwt`,
  secret from `JWT_SECRET`).
- `JwtAuthGuard` (`apps/api/src/modules/shared/jwt-auth.guard.ts`) verifies
  a `Authorization: Bearer <token>` header and would populate
  `request.user` — but it is not attached to any route via `@UseGuards`.
- The WebSocket gateway (`/events` namespace) **does** enforce this: it
  requires a valid JWT in the Socket.IO handshake (`auth.token` or an
  `Authorization` header) and disconnects anonymous sockets immediately.

## GraphQL

Endpoint: `POST /graphql`. Introspection and the Apollo sandbox/playground
are enabled (`introspection: true, playground: true` in
`GraphQLModule.forRoot`) — do not enable this in a context where the
schema itself is sensitive without reconsidering that default.

### Queries

| Query                 | Returns  | Resolver                | Notes                                                                                                                                                                                   |
| --------------------- | -------- | ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `authHealth`          | `String` | `AuthResolver`          | `AuthService.getStatus()` — static string, no DB call                                                                                                                                   |
| `usersHealth`         | `String` | `UsersResolver`         | Static string                                                                                                                                                                           |
| `notificationsHealth` | `String` | `NotificationsResolver` | Static string                                                                                                                                                                           |
| `chainHealth`         | `String` | `BlockchainResolver`    | **Real check** — calls `ChainProviderService.verifyConnection()`, reports `"Connected to <network>"`, `"Blockchain listener disabled (CHAIN_RPC_URL not set)"`, or the connection error |

Example:

```graphql
query SystemStatus {
  authHealth
  usersHealth
  notificationsHealth
  chainHealth
}
```

```json
{
  "data": {
    "authHealth": "Authentication skeleton ready",
    "usersHealth": "Users module skeleton ready",
    "notificationsHealth": "Notifications module skeleton ready",
    "chainHealth": "Connected to hardhat-local"
  }
}
```

This is the only query `apps/web`/`apps/admin` actually call
(`lib/graphql/queries.ts` → `SYSTEM_STATUS_QUERY` in both apps).

### Mutations

| Mutation  | Args                                | Returns                                                 | Notes                                                          |
| --------- | ----------------------------------- | ------------------------------------------------------- | -------------------------------------------------------------- |
| `login`   | `email: String!, password: String!` | `String` (JSON-encoded `{ accessToken, refreshToken }`) | Plaintext password comparison — see [SECURITY.md](SECURITY.md) |
| `refresh` | `refreshToken: String!`             | `String` (JSON-encoded `{ accessToken, refreshToken }`) | Verifies + rotates the refresh token against `Session`         |

Both mutations return a JSON-encoded string rather than a typed object —
this is a known rough edge (no `TokenPair` GraphQL type defined yet); when
this is revisited, define a proper object type instead of hand-encoding
JSON into a `String`.

Example:

```graphql
mutation Login {
  login(email: "user@cdcplatform.local", password: "changeme")
}
```

### Subscriptions

None. Real-time delivery today goes over the separate Socket.IO
`/events` namespace (below), not a GraphQL subscription.

## WebSocket (`/events` namespace)

Socket.IO, requires a JWT on connect (see
[Authentication](#authentication)). Server → client events:

| Event          | Payload                        | Emitted by                                                                                                                                  |
| -------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `pong`         | `{ data, receivedAt }`         | In response to a client `ping` — used for connection-health round-trip latency measurement (`apps/web`/`apps/admin`'s `useLiveSocket` hook) |
| `notification` | The created `Notification` row | `AppGateway.notifyUser()`, called by `NotificationsDispatchProcessor` when a blockchain event affects a known wallet                        |

Client → server: `ping` (`{ at: <timestamp> }`, any payload accepted).

## REST endpoints

| Method | Path                | Purpose                                                                                                       | Auth |
| ------ | ------------------- | ------------------------------------------------------------------------------------------------------------- | ---- |
| `GET`  | `/api`              | Root hello-world (`AppController`)                                                                            | none |
| `GET`  | `/api/health`       | Full health report: memory + Postgres + Redis                                                                 | none |
| `GET`  | `/api/health/live`  | Liveness — process alive, no external checks                                                                  | none |
| `GET`  | `/api/health/ready` | Readiness — Postgres + Redis reachable                                                                        | none |
| `GET`  | `/metrics`          | Prometheus scrape endpoint (default Node.js metrics + `cdc_api_requests_total`, `cdc_api_active_connections`) | none |
| `GET`  | `/api/docs`         | Swagger/OpenAPI UI (disabled when `NODE_ENV=test`)                                                            | none |

Full semantics of the three health endpoints (what "ready" actually
checks and why it's split from "live"):
[OPERATIONS.md](OPERATIONS.md#health-checks).

## External REST APIs

None are called by `apps/api` today. The blockchain module talks to a
configured EVM JSON-RPC endpoint (`CHAIN_RPC_URL`) via `ethers.js`, not a
REST API — see [BLOCKCHAIN.md](BLOCKCHAIN.md).

## Error codes

`AllExceptionsFilter` (`apps/api/src/common/all-exceptions.filter.ts`)
formats every unhandled exception into:

```json
{ "statusCode": 500, "message": "Internal server error", "path": "/api/..." }
```

or, for a Nest `HttpException` (validation errors, `UnauthorizedException`,
etc.), the exception's own status code and response body merged into the
same envelope. There is no application-specific error code taxonomy (e.g.
`"CDC_INSUFFICIENT_BALANCE"`) yet — errors are plain HTTP status codes plus
a message. `class-validator`-driven request validation
(`ValidationPipe({ whitelist: true, transform: true })`) returns Nest's
standard 400 shape with a `message` array of field errors.

5xx errors are reported to Sentry (when `SENTRY_DSN` is set); 4xx errors
and anything under `/api/health*` are not, to avoid noise — see
[OPERATIONS.md](OPERATIONS.md).

## Rate limiting

Not implemented at the application layer (no `@nestjs/throttler` or
equivalent). Rate limiting exists only at the Nginx edge in production
(`limit_req_zone` in `nginx/nginx.conf`, applied per server block in
`nginx/templates/default.conf.template` — `general` zone at 20 r/s for
web/admin/grafana, `api` zone at 10 r/s for the API). Local/dev requests
and direct-to-container requests (bypassing Nginx) are not rate-limited at
all.

## CORS

`app.enableCors({ origin: process.env.WEB_APP_URL ?? 'http://localhost:3000', credentials: true })`
— a single allowed origin, not a list. `apps/admin` and any other future
consumer must share the same `WEB_APP_URL` origin or CORS will reject
them; this will need to become a list (or a wildcard-with-allowlist
function) once more than one frontend origin needs API access
concurrently.
