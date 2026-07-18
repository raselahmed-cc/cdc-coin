# Sequence Diagrams — index

The primary flows each have their own file (linked below) and are
mirrored in [ARCHITECTURE.md](../../ARCHITECTURE.md#sequence-diagrams) —
update both together. Two flows below (Wallet Login, Reward Claim,
Notifications) don't have enough independent complexity to warrant their
own file and are kept only in ARCHITECTURE.md; linked here for
discoverability.

| Flow                 | File                                                                                        | Real end-to-end?                                                     |
| -------------------- | ------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Authentication       | [authentication-flow.md](authentication-flow.md)                                            | Backend only — no UI wires it up                                     |
| Wallet Login         | [ARCHITECTURE.md § Wallet Login](../../ARCHITECTURE.md#wallet-login-browser-wallet-connect) | Connect only — no session is created                                 |
| Token Transfer       | [blockchain-flow.md](blockchain-flow.md)                                                    | Yes                                                                  |
| Staking              | [staking-flow.md](staking-flow.md)                                                          | Yes, with a known contract-level event-ambiguity risk                |
| Treasury             | [treasury-flow.md](treasury-flow.md)                                                        | No — documents the gap, not a working flow                           |
| Reward Claim         | [ARCHITECTURE.md § Reward Claim](../../ARCHITECTURE.md#reward-claim)                        | Yes (on-chain + finalization) — UI claim buttons are local-only      |
| Notifications        | [ARCHITECTURE.md § Notifications](../../ARCHITECTURE.md#notifications)                      | Yes, including the live WebSocket push                               |
| GraphQL request path | [graphql-flow.md](graphql-flow.md)                                                          | Real for the one query dashboards call; everything else is mock data |
