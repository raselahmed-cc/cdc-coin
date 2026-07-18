# Architecture Decision Records

This is the index of every Architecture Decision Record (ADR) for CDC
Platform. The full text of each decision lives in
[`docs/adr/`](docs/adr/) — one Markdown file per decision, numbered
sequentially and never renumbered or deleted, even if a later ADR
supersedes an earlier one (a superseding ADR says so explicitly in its own
Context section and updates the superseded ADR's Status).

Every decision record follows the same structure: Decision Number, Date,
Status, Context, Problem, Options Considered, Chosen Solution, Reasoning,
Consequences, Future Impact. See any file in `docs/adr/` for the template
in practice.

## Log

| ADR                                              | Decision                                                                                  | Status                   | Date          |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------- | ------------------------ | ------------- |
| [ADR-001](docs/adr/ADR-001-graphql.md)           | Use GraphQL instead of REST as the primary API style                                      | Accepted                 | 2026-07-17    |
| [ADR-002](docs/adr/ADR-002-monorepo.md)          | Monorepo with npm workspaces + Turborepo                                                  | Accepted                 | 2026-07-17    |
| [ADR-003](docs/adr/ADR-003-prisma.md)            | Prisma as the ORM                                                                         | Accepted                 | 2026-07-17    |
| [ADR-004](docs/adr/ADR-004-postgresql.md)        | PostgreSQL as the primary datastore                                                       | Accepted                 | 2026-07-17    |
| [ADR-005](docs/adr/ADR-005-bullmq.md)            | BullMQ + Redis for background job processing                                              | Accepted                 | 2026-07-18    |
| [ADR-006](docs/adr/ADR-006-nextjs-app-router.md) | Two separate Next.js App Router apps (user + admin)                                       | Accepted                 | 2026-07-17    |
| [ADR-007](docs/adr/ADR-007-docker-multistage.md) | Multi-stage Docker builds with Next.js standalone output                                  | Accepted                 | 2026-07-18    |
| [ADR-008](docs/adr/ADR-008-rbac-scaffolding.md)  | RBAC as two independent, not-yet-connected layers (API guards + admin client-side gating) | Accepted, open follow-up | 2026-07-17/18 |

## When to write a new ADR

Write one whenever a decision is hard to reverse, affects more than one
module/app, or a future contributor would reasonably ask "why is it built
this way?" — a new datastore, a new framework, a change to the module
boundary between two apps, a security-model change, a breaking schema
decision. Routine implementation choices (which React hook, which utility
function) don't need one.

Add the new file to `docs/adr/` following the existing numbering and
filename pattern (`ADR-00N-short-slug.md`), then add a row to the Log
table above in the same commit — an ADR that isn't indexed here is easy to
lose.
