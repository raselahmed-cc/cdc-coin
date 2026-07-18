'use client';

import { createContext, useContext, useMemo, useState } from 'react';

export const ROLES = ['super_admin', 'admin', 'support', 'auditor', 'viewer'] as const;
export type Role = (typeof ROLES)[number];

export const PERMISSIONS = [
  'dashboard.view',
  'users.view',
  'users.manage',
  'wallets.view',
  'wallets.manage',
  'treasury.view',
  'treasury.manage',
  'transactions.view',
  'transactions.export',
  'staking.view',
  'staking.manage',
  'rewards.view',
  'rewards.manage',
  'analytics.view',
  'audit.view',
  'settings.view',
  'settings.manage',
  'roles.view',
  'roles.manage',
  'permissions.view',
  'permissions.manage',
  'notifications.view',
  'notifications.manage',
  'announcements.view',
  'announcements.manage',
] as const;
export type Permission = (typeof PERMISSIONS)[number];

export const PERMISSION_GROUPS: { label: string; permissions: Permission[] }[] = [
  { label: 'Dashboard', permissions: ['dashboard.view'] },
  { label: 'Users', permissions: ['users.view', 'users.manage'] },
  { label: 'Wallets', permissions: ['wallets.view', 'wallets.manage'] },
  { label: 'Treasury', permissions: ['treasury.view', 'treasury.manage'] },
  { label: 'Transactions', permissions: ['transactions.view', 'transactions.export'] },
  { label: 'Staking', permissions: ['staking.view', 'staking.manage'] },
  { label: 'Rewards', permissions: ['rewards.view', 'rewards.manage'] },
  { label: 'Analytics', permissions: ['analytics.view'] },
  { label: 'Audit logs', permissions: ['audit.view'] },
  { label: 'Settings', permissions: ['settings.view', 'settings.manage'] },
  { label: 'Roles', permissions: ['roles.view', 'roles.manage'] },
  { label: 'Permissions', permissions: ['permissions.view', 'permissions.manage'] },
  { label: 'Notifications', permissions: ['notifications.view', 'notifications.manage'] },
  { label: 'Announcements', permissions: ['announcements.view', 'announcements.manage'] },
];

export const DEFAULT_ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  super_admin: [...PERMISSIONS],
  admin: [
    'dashboard.view',
    'users.view',
    'users.manage',
    'wallets.view',
    'wallets.manage',
    'treasury.view',
    'treasury.manage',
    'transactions.view',
    'transactions.export',
    'staking.view',
    'staking.manage',
    'rewards.view',
    'rewards.manage',
    'analytics.view',
    'audit.view',
    'settings.view',
    'notifications.view',
    'notifications.manage',
    'announcements.view',
    'announcements.manage',
  ],
  support: [
    'dashboard.view',
    'users.view',
    'users.manage',
    'wallets.view',
    'transactions.view',
    'notifications.view',
    'notifications.manage',
  ],
  auditor: [
    'dashboard.view',
    'users.view',
    'wallets.view',
    'treasury.view',
    'transactions.view',
    'staking.view',
    'rewards.view',
    'analytics.view',
    'audit.view',
  ],
  viewer: ['dashboard.view', 'users.view', 'transactions.view', 'analytics.view'],
};

export const ROLE_LABELS: Record<Role, string> = {
  super_admin: 'Super Admin',
  admin: 'Admin',
  support: 'Support',
  auditor: 'Auditor',
  viewer: 'Viewer',
};

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  super_admin: 'Full platform control, including roles, permissions, and destructive settings.',
  admin: 'Day-to-day operations across users, treasury, staking, and content. No role/permission edits.',
  support: 'Front-line user and wallet support. Read-only on financial and governance data.',
  auditor: 'Read-only access across the platform plus the audit trail, for compliance review.',
  viewer: 'Minimal read-only access for stakeholders who only need headline numbers.',
};

/* eslint-disable no-unused-vars -- type-only call signatures; base rule doesn't parse TS function types */
interface RoleContextValue {
  role: Role;
  setRole: (role: Role) => void;
  permissions: Set<Permission>;
  permissionOverrides: Record<Role, Permission[]>;
  setPermissionOverrides: (updater: (current: Record<Role, Permission[]>) => Record<Role, Permission[]>) => void;
  can: (permission: Permission) => boolean;
}
/* eslint-enable no-unused-vars */

const RoleContext = createContext<RoleContextValue | null>(null);

export function RoleProvider({ children }: { children: React.ReactNode }) {
  const [role, setRole] = useState<Role>('super_admin');
  const [permissionOverrides, setPermissionOverrides] = useState<Record<Role, Permission[]>>(
    DEFAULT_ROLE_PERMISSIONS
  );

  const permissions = useMemo(() => new Set(permissionOverrides[role]), [permissionOverrides, role]);

  const value = useMemo<RoleContextValue>(
    () => ({
      role,
      setRole,
      permissions,
      permissionOverrides,
      setPermissionOverrides,
      can: (permission: Permission) => permissions.has(permission),
    }),
    [role, permissions, permissionOverrides]
  );

  return <RoleContext.Provider value={value}>{children}</RoleContext.Provider>;
}

export function useRole(): RoleContextValue {
  const ctx = useContext(RoleContext);
  if (!ctx) throw new Error('useRole must be used within a RoleProvider');
  return ctx;
}

export function useCan(permission: Permission): boolean {
  return useRole().can(permission);
}
