# ADR-008: RBAC exists as two independent layers — API guard scaffolding and admin-app client-side gating

- **Date:** 2026-07-17 (API scaffolding), 2026-07-18 (admin app)
- **Status:** Accepted, with an explicitly open follow-up (see Consequences)

## Context

Two different parts of the platform need role/permission-based access
control: the API (protecting resolvers/routes by role) and the admin
console (hiding/disabling UI by role for 14 pages across users, wallets,
treasury, staking, settings, roles, permissions, etc.).

## Problem

Design an authorization model for both layers without a real
authentication flow wired end-to-end yet (`login`/`refresh` mutations
exist and issue real JWTs against the `User`/`Session` tables, but no
resolver or admin-app request currently verifies one — see
[SECURITY.md](../../SECURITY.md)).

## Options Considered

1. **Build full auth end-to-end first, RBAC second** — correct order for a
   production system, but blocks all other feature work (dashboards,
   blockchain integration) on one long auth project.
2. **Scaffold both layers' _shape_ now, wire real enforcement later** —
   ship the guard/decorator infrastructure and the permission model so
   feature code is written _against_ the right shape from day one, with
   enforcement itself as a tracked, explicit gap.
3. **Skip RBAC entirely until auth is done** — feature code (especially
   the admin console) would need retrofitting later to even have a
   permission model to check against.

## Chosen Solution

Option 2, implemented as two independent pieces that are **not yet
connected to each other or to real authentication**:

- **API**: `JwtAuthGuard` (verifies a bearer JWT), `RbacGuard` (checks
  `@Roles()`/`@Permissions()` metadata against `request.user`), and
  `PermissionMiddleware` in `apps/api/src/modules/shared/`. None of these
  are applied to any resolver or controller today (`grep -r UseGuards
apps/api/src/modules` returns nothing).
- **Admin app**: `lib/rbac.tsx` defines 5 roles × 25 permissions
  (`DEFAULT_ROLE_PERMISSIONS`), a `RoleProvider` React context, a
  `RequirePermission` page guard, and a `RoleSwitcher` in the topbar that
  changes the _client-side_ active role for demo purposes — there is no
  server-side session backing which role is "really" active.

## Reasoning

- Writing admin-console pages against a real permission model
  (`RequirePermission permission="users.manage"`) from the start means no
  retrofit is needed once real sessions exist — only the _source_ of the
  current user's permissions changes (from `RoleProvider`'s local state to
  a real session/JWT claim).
- The API guards exist as ready-to-apply building blocks so wiring them
  onto a resolver is a one-line `@UseGuards(...)` addition, not a design
  exercise, once auth is prioritized.

## Consequences — this is the most important gap to close next

- **The admin console's RBAC is not a real security boundary.** Anyone
  with access to the admin app's browser console can flip the active role
  to Super Admin. This is fine for the current demo/development state and
  is explicitly documented as such in
  [SECURITY.md](../../SECURITY.md) and the admin app's own `RoleSwitcher`
  tooltip — but must not be treated as production-ready access control.
- **No GraphQL resolver or REST route is currently authorization-checked**,
  including ones that will handle real money-adjacent data once the mock
  data in `apps/web`/`apps/admin` is replaced with real resolvers.
- Two independent permission vocabularies exist (API's free-form
  `@Roles('admin')` strings vs. admin app's typed `Permission` union) with
  no shared source of truth — they will need reconciling when real
  end-to-end auth is built, likely by generating one from the other or
  defining both from a shared `packages/shared` export.

## Future Impact

Before any resolver/route handles real user-owned or financial data:

1. Wire `login`/`refresh` through to an actual `Authorization` header
   check on the client (currently unimplemented in `apps/web`/`apps/admin`).
2. Apply `@UseGuards(JwtAuthGuard, RbacGuard)` + `@Roles(...)`/
   `@Permissions(...)` to every resolver that isn't a public health check.
3. Replace the admin app's `RoleSwitcher`-driven `RoleProvider` with a
   provider backed by the authenticated session's real role/permission
   claims.

Track this as the single highest-priority item in
[ROADMAP.md](../../ROADMAP.md) until it's done.
