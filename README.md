# CDC Platform

CDC Platform is a modular monorepo for a secure, scalable cryptocurrency ecosystem. The Phase 1 scaffold includes functional web, admin, API, and smart contract applications, with additional application directories prepared for future expansion.

## Structure

- apps/web — Next.js experience portal
- apps/admin — Next.js administration experience
- apps/api — NestJS API service
- apps/contracts — Hardhat smart contract workspace
- apps/marketplace, apps/exchange, apps/launchpad, apps/nft, apps/merchant, apps/mobile, apps/payment-gateway, apps/docs — scaffolded for later phases

## Development

```bash
npm install
npm run dev
```

## Validation

```bash
npm run build
npm run lint
npm run test
```
