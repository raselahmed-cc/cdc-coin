# Deployment — deep dive index

The canonical deployment document is [DEPLOYMENT.md](../../DEPLOYMENT.md)
at the repo root — TLS setup, environment configuration, first deploy,
CI/CD, monitoring access, health checks, backups, rollback, and
troubleshooting. Topology diagram:
[`../diagrams/deployment-diagram.md`](../diagrams/deployment-diagram.md).

Config referenced by that guide lives at: `docker-compose.prod.yml`
(repo root), `apps/*/Dockerfile`, `nginx/`, `.env.production.example`.
