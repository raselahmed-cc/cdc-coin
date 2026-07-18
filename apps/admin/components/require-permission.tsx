'use client';

import { useRole, type Permission } from '@/lib/rbac';
import { AccessDenied } from './access-denied';

export function RequirePermission({ permission, children }: { permission: Permission; children: React.ReactNode }) {
  const { can, role } = useRole();

  if (!can(permission)) {
    return <AccessDenied permission={permission} role={role} />;
  }

  return <>{children}</>;
}

export function Can({ permission, children }: { permission: Permission; children: React.ReactNode }) {
  const { can } = useRole();
  return can(permission) ? <>{children}</> : null;
}
