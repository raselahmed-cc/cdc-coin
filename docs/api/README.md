# API — deep dive index

The canonical API document is [API.md](../../API.md) at the repo root —
every GraphQL query/mutation, REST endpoint, WebSocket event, and the
auth/CORS/rate-limiting caveats that apply to all of them. Flow diagram:
[`../diagrams/graphql-flow.md`](../diagrams/graphql-flow.md).

Introspect the live schema directly at `GET /graphql` (Apollo
sandbox/playground, enabled by default — see the note in `API.md` about
reconsidering that in a context where schema exposure matters) or via
`GET /api/docs` for the REST/Swagger surface.
