# Database — deep dive index

The canonical database document is [DATABASE.md](../../DATABASE.md) at
the repo root — table descriptions, relationships, indexes, constraints,
migration history, performance notes. ER diagram source:
[`../diagrams/database-er-diagram.md`](../diagrams/database-er-diagram.md).

The actual schema lives at `apps/api/prisma/schema.prisma`; migrations at
`apps/api/prisma/migrations/`. Nothing in this directory duplicates
either — update `DATABASE.md` in the same commit as a schema change (see
[CONTRIBUTING.md](../../CONTRIBUTING.md)), don't add a second copy here.
