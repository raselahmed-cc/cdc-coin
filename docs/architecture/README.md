# Architecture — deep dive index

The canonical architecture document is [ARCHITECTURE.md](../../ARCHITECTURE.md)
at the repo root — read that first. This directory exists for
architecture material that's too detailed for the root doc:

- Diagram sources: [`../diagrams/`](../diagrams/) (system, deployment,
  dependency graph, and every sequence diagram — kept in sync with
  ARCHITECTURE.md's embedded copies).
- ADRs explaining _why_ each major structural decision was made:
  [`../adr/`](../adr/), indexed in [DECISIONS.md](../../DECISIONS.md).

Nothing else lives here yet — add module-specific deep dives (e.g. a
long-form writeup of the `BlockchainModule`'s internals beyond what
[BLOCKCHAIN.md](../../BLOCKCHAIN.md) covers) if/when the root document
gets too long for a topic to stay inline.
