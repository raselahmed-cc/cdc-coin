# ADR-002: Monorepo with npm workspaces + Turborepo

- **Date:** 2026-07-17
- **Status:** Accepted

## Context

CDC Platform is planned as a family of applications sharing one domain
(users, wallets, the CDC token, staking) — today `web`, `admin`, `api`, and
`contracts` are real; `exchange`, `marketplace`, `nft`, `merchant`,
`mobile`, `payment-gateway`, `launchpad`, `docs` are scaffolded
placeholders for later phases (see [ROADMAP.md](../../ROADMAP.md)).

## Problem

Multiple polyrepos would duplicate CI config, TypeScript config, linting
config, and (eventually) shared types/UI components across every app, and
make cross-app changes (e.g. a Prisma schema change that both `api` and a
future service depend on) require coordinated multi-repo PRs.

## Options Considered

1. **Separate repos per app**, coordinated via published npm packages for
   anything shared.
2. **Monorepo, single package (no workspaces)** — one `package.json`,
   everything imported by relative path.
3. **Monorepo with npm workspaces + Turborepo** — `apps/*` and
   `packages/*`, each with its own `package.json`, built/tested/linted via
   `turbo run <task>` with dependency-aware caching.

## Chosen Solution

Option 3. Root `package.json` declares `workspaces: ["apps/*", "packages/*"]`
(npm, not pnpm — see note below); `turbo.json` defines `build`/`lint`/`test`/
`dev` pipelines with `dependsOn: ["^build"]` so a package is built before
anything that depends on it, and `turbo`'s local cache skips unchanged
workspaces (`Cached: N cached` in `npm run build` output).

## Reasoning

- One CI pipeline (`.github/workflows/ci.yml`), one lockfile, one place to
  bump shared tooling versions (TypeScript, ESLint, Prettier).
- `packages/shared`, `packages/ui`, `packages/config` exist as the seam for
  code sharing across apps once it's actually needed — today they're
  minimal (`readEnv`, `getServiceUrl`, `createBrandSurface` helpers) and
  **not yet imported by any app**; they're infrastructure for the future
  expansion phase, not dead weight to remove.
- Turborepo's task graph means `npm run build` at the root only rebuilds
  what changed, which matters once the scaffold apps in `apps/*` start
  filling in.

## Trade-offs / Consequences

- A `pnpm-workspace.yaml` file exists at the root but is **unused** — the
  project standardized on npm (`packageManager: "npm@10.8.2"` in the root
  `package.json`, and every Dockerfile/CI step uses `npm ci`/`npm install`).
  This is a known inconsistency, not an active pnpm setup; either adopt
  pnpm properly or delete the stray file — don't let both configs drift
  further apart.
- A single lockfile means one broken dependency in any workspace can block
  installs for the whole repo.
- Docker builds need the _entire_ workspace tree present to run `npm ci`
  (see `apps/*/Dockerfile`'s `COPY --parents apps/*/package.json
packages/*/package.json`), which is more build-context complexity than a
  single-app repo would need.

## Future Impact

When a scaffolded app (e.g. `apps/exchange`) becomes real, it plugs into
the existing `turbo.json` pipelines automatically by matching the
`build`/`lint`/`test`/`dev` script names Turborepo expects. If/when actual
code-sharing across apps starts (e.g. a shared GraphQL client or design
tokens), that's what `packages/shared`/`packages/ui` are for — resist the
urge to inline-duplicate instead.
