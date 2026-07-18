import type { Permission } from '@/lib/rbac';

export interface NavItem {
  label: string;
  href: string;
  permission: Permission;
  icon: string;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  { label: 'Overview', items: [{ label: 'Dashboard', href: '/dashboard', permission: 'dashboard.view', icon: 'grid' }] },
  {
    label: 'Operations',
    items: [
      { label: 'Users', href: '/users', permission: 'users.view', icon: 'users' },
      { label: 'Wallets', href: '/wallets', permission: 'wallets.view', icon: 'wallet' },
      { label: 'Transactions', href: '/transactions', permission: 'transactions.view', icon: 'arrows' },
    ],
  },
  {
    label: 'Finance',
    items: [
      { label: 'Treasury', href: '/treasury', permission: 'treasury.view', icon: 'bank' },
      { label: 'Staking', href: '/staking', permission: 'staking.view', icon: 'coins' },
      { label: 'Rewards', href: '/rewards', permission: 'rewards.view', icon: 'gift' },
    ],
  },
  {
    label: 'Insights',
    items: [
      { label: 'Analytics', href: '/analytics', permission: 'analytics.view', icon: 'chart' },
      { label: 'Audit Logs', href: '/audit-logs', permission: 'audit.view', icon: 'clipboard' },
    ],
  },
  {
    label: 'Governance',
    items: [
      { label: 'Roles', href: '/roles', permission: 'roles.view', icon: 'shield' },
      { label: 'Permissions', href: '/permissions', permission: 'permissions.view', icon: 'lock' },
    ],
  },
  {
    label: 'Engagement',
    items: [
      { label: 'Notifications', href: '/notifications', permission: 'notifications.view', icon: 'bell' },
      { label: 'Announcements', href: '/announcements', permission: 'announcements.view', icon: 'megaphone' },
    ],
  },
  { label: 'System', items: [{ label: 'Settings', href: '/settings', permission: 'settings.view', icon: 'gear' }] },
];
