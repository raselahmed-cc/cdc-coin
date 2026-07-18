# Contributing

## Setup

See [README.md](README.md#development-setup) for environment setup.
Short version: `npm install` at the repo root, `npm run dev` to run
everything, `npm run build`/`lint`/`test` before pushing.

## Documentation is part of the implementation

**This is not optional.** If your change touches architecture,
infrastructure, an API surface, the database schema, security posture,
deployment, or business logic (tokenomics, staking behavior, reward
calculation, etc.), update the relevant documentation **in the same
commit** — not a follow-up PR, not "later."

| If you change...                                                         | Update...                                                                                                                                                                                                                                                                             |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A module boundary, data flow, or infrastructure component                | [ARCHITECTURE.md](ARCHITECTURE.md) (and the matching diagram in [`docs/diagrams/`](docs/diagrams/) if one exists)                                                                                                                                                                     |
| The Prisma schema                                                        | [DATABASE.md](DATABASE.md) — table description, ER diagram, migration history table                                                                                                                                                                                                   |
| A GraphQL query/mutation/subscription or REST route                      | [API.md](API.md)                                                                                                                                                                                                                                                                      |
| A smart contract, its deployment, or `apps/api`'s chain integration      | [BLOCKCHAIN.md](BLOCKCHAIN.md)                                                                                                                                                                                                                                                        |
| Anything with tokenomics implications (supply, staking rate, allocation) | [TOKENOMICS.md](TOKENOMICS.md) — and don't invent numbers that aren't actually enforced by code; say so if they aren't, per that file's existing convention                                                                                                                           |
| Auth, authorization, secrets, or a security-relevant dependency          | [SECURITY.md](SECURITY.md)                                                                                                                                                                                                                                                            |
| Docker, Compose, Nginx, TLS, migrations-in-prod, backup/restore          | [DEPLOYMENT.md](DEPLOYMENT.md)                                                                                                                                                                                                                                                        |
| Monitoring, alerting, logging, scaling behavior                          | [OPERATIONS.md](OPERATIONS.md)                                                                                                                                                                                                                                                        |
| Test coverage or test infrastructure                                     | [TESTING.md](TESTING.md)                                                                                                                                                                                                                                                              |
| A decision that's hard to reverse, cross-module, or a future             |
| contributor would reasonably ask "why is it built this way?"             | a new ADR in [`docs/adr/`](docs/adr/), indexed in [DECISIONS.md](DECISIONS.md) — see that file for when one is warranted                                                                                                                                                              |
| Anything user-facing or notable                                          | [CHANGELOG.md](CHANGELOG.md) — add an entry under `[Unreleased]`, following [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) categories (Added/Changed/Deprecated/Removed/Fixed/Security). **Never delete or rewrite a previous entry** — a reverted change gets a new entry. |
| Scope/sequencing of planned work                                         | [ROADMAP.md](ROADMAP.md)                                                                                                                                                                                                                                                              |

**If documentation is inconsistent with the code, that's a bug** — fix
the documentation (or the code, if the doc was actually right and the
code drifted) with the same urgency as any other bug, in the PR that
introduces or discovers the inconsistency.

Every document in this repo is written for the audience it names in
[README.md](README.md#documentation): onboarding engineers, auditors,
DevOps engineers, security reviewers, future contributors. Write
accordingly — state what's real vs. mocked/planned explicitly (see
[TOKENOMICS.md](TOKENOMICS.md) and [SECURITY.md](SECURITY.md) for the
standard this repo holds itself to), don't round up "scaffolded" to
"implemented."

## Code conventions

- **TypeScript strict mode** everywhere (`tsconfig.base.json`) — no
  `any` without a specific reason, prefer narrow types.
- **ESLint**: `no-unused-vars` runs as a warning, not an error, across
  the repo — a known false-positive source for constructor-injected
  NestJS providers and TS-only type signatures (base ESLint doesn't
  parse TS call signatures). Zero **errors** is the actual bar CI
  enforces; pre-existing warnings of this shape are tolerated rather
  than suppressed file-by-file — follow the existing pattern in a given
  file rather than inventing a new suppression style.
- **Prettier** via `npm run format` at the root.
- **No comments explaining _what_ code does** — name things so it's
  obvious. Comments are for _why_: a non-obvious constraint, a
  workaround, a decision that would otherwise look wrong on a second
  read (see the comments already in e.g.
  `apps/api/src/modules/blockchain/transaction-listener.service.ts` for
  the intended density and tone).
- **Decimal precision for money/tokens**: never `Float`/`Int` for a
  balance or amount — use Prisma `Decimal` with explicit precision,
  matching the existing `@db.Decimal(12,2)` (USD ledger) vs.
  `@db.Decimal(38,18)` (on-chain wei-derived) convention in
  `schema.prisma`. See [DATABASE.md](DATABASE.md).

## Before opening a PR

```bash
npm run build
npm run lint
npm run test
```

All three run via Turborepo across every workspace and are what CI
(`.github/workflows/ci.yml`) checks. If you touched a Dockerfile, CI's
`docker-build` job will build it for real on push — you can also run
`docker build -f apps/<app>/Dockerfile .` from the repo root locally if
Docker is available to you (see [ADR-007](docs/adr/ADR-007-docker-multistage.md)
for why the build context is the repo root, not the app directory).

## Commits and PRs

- Keep commits scoped to one logical change; a schema change, its
  migration, and its `DATABASE.md` update belong in one commit, not
  three.
- PR description should state _why_, not just _what_ — the diff already
  shows what changed.
- No enforced commit message format today (no Conventional Commits
  linting configured) — write clear, specific messages.

## Testing expectations

See [TESTING.md](TESTING.md) for the current (thin) state of test
coverage and where it needs to grow. At minimum: don't reduce existing
coverage, and prefer adding a test alongside new business logic
(especially anything with a failure/revert path — see that file's
guidance on contract tests).

## Architecture Decision Records

See [DECISIONS.md](DECISIONS.md) for the full process. Short version:
copy the structure of any existing file in [`docs/adr/`](docs/adr/),
number it sequentially, and add it to the log table in
[DECISIONS.md](DECISIONS.md) in the same commit.
