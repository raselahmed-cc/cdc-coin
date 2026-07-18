# ADR-007: Multi-stage Docker builds with Next.js standalone output

- **Date:** 2026-07-18
- **Status:** Accepted

## Context

Milestone 9 required production-ready Docker images for `api`, `web`, and
`admin`. The repo's original root `Dockerfile` was a single-stage,
dev-mode image (`npm run dev` as `CMD`) never intended for production.

## Problem

Build images that are small, don't ship devDependencies or source maps
into production, and boot reliably from a clean container (no dev-server
file watching, no monorepo source tree needed at runtime).

## Options Considered

1. **Single-stage image running `npm run dev`/`next dev`** — what existed
   before; ships the entire monorepo source tree, all devDependencies, and
   a dev server not meant for production traffic.
2. **Single-stage image running the production build** — smaller than (1)
   but still ships the full `node_modules` (dev + prod deps) and monorepo
   source.
3. **Multi-stage build**: a `deps` stage (full `npm ci`), a `build` stage
   (compile/bundle), and a slim `runtime` stage copying only what's needed
   to run — compiled `dist/` + pruned `node_modules` for the API;
   Next.js's `output: 'standalone'` trace (server code + only the
   `node_modules` subset actually imported) for `web`/`admin`.

## Chosen Solution

Option 3, one Dockerfile per app (`apps/api/Dockerfile`,
`apps/web/Dockerfile`, `apps/admin/Dockerfile`), all built from the
**monorepo root** as build context (`docker build -f apps/api/Dockerfile .`)
since npm workspaces need the full workspace tree to install correctly.
Each runtime stage runs as a non-root user (`cdc`) with a Docker
`HEALTHCHECK` hitting the app's own health endpoint.

## Reasoning

- The API's `dist/` + `npm prune --omit=dev` runtime stage ships no
  TypeScript source, no devDependencies (`ts-node-dev`, `jest`, etc.), and
  no other workspace's code.
- Next.js `output: 'standalone'` traces the minimal `node_modules` subset
  a given app actually needs — verified directly in Milestone 9 by
  running `.next/standalone/apps/web/server.js` outside Docker and
  confirming it serves real responses with security headers intact.
- `COPY --parents apps/*/package.json packages/*/package.json` (a
  BuildKit 1.7+ feature) preserves per-workspace layer caching for `npm ci`
  without needing to copy full source into the `deps` stage.

## Trade-offs / Consequences

- **Prisma + Alpine gotcha, hit directly during this work**: the default
  Prisma `generator` block only builds a query-engine binary for the host
  platform. Without an explicit `linux-musl-openssl-3.0.x` binary target,
  the `api` image would build successfully and then fail at runtime with
  "no compatible engine found" — see [ADR-003](./ADR-003-prisma.md) and
  `apps/api/prisma/schema.prisma`'s `binaryTargets`.
- Next.js standalone output does **not** include `public/` or
  `.next/static/` automatically (a common surprise) — both Dockerfiles
  copy them in explicitly as a separate `COPY` from the build stage.
- None of the three Dockerfiles were build-tested with real `docker build`
  in this project's development sandbox (Docker Desktop wasn't available
  there) — validated instead via `docker compose config` (syntax) and by
  running each app's compiled/standalone output directly. CI's
  `docker-build` job (`.github/workflows/ci.yml`) is the first point these
  actually get built with real Docker, on every push.

## Future Impact

Any new production-bound app added to `apps/*` should follow the same
three-stage pattern (`deps` → `build` → slim `runtime`, non-root user,
`HEALTHCHECK`) rather than a single-stage image — see
`apps/api/Dockerfile` for the Node/Nest shape and `apps/web/Dockerfile`
for the Next.js standalone shape as the two templates to copy from.
