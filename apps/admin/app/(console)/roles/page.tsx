'use client';

import Link from 'next/link';
import { RequirePermission } from '@/components/require-permission';
import { PageHeader } from '@/components/page-header';
import { cardClass, mutedTextClass } from '@/lib/ui';
import { ROLES, ROLE_LABELS, ROLE_DESCRIPTIONS, PERMISSIONS, useRole } from '@/lib/rbac';
import { staffCountByRole, adminStaff } from '@/lib/mock/admin-staff';

export default function RolesPage() {
  const { permissionOverrides } = useRole();

  return (
    <RequirePermission permission="roles.view">
      <PageHeader title="Roles" description="Staff roles and how many permissions each carries." />

      <div className="grid gap-4 md:grid-cols-2">
        {ROLES.map((role) => (
          <div key={role} className={cardClass}>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">{ROLE_LABELS[role]}</h2>
              <span className="rounded-full bg-fuchsia-500/10 px-2.5 py-1 text-xs font-medium text-fuchsia-600 dark:text-fuchsia-400">
                {staffCountByRole(role)} member{staffCountByRole(role) === 1 ? '' : 's'}
              </span>
            </div>
            <p className={`mt-2 text-sm ${mutedTextClass}`}>{ROLE_DESCRIPTIONS[role]}</p>
            <p className={`mt-3 text-sm ${mutedTextClass}`}>{permissionOverrides[role].length} of {PERMISSIONS.length} permissions granted</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {adminStaff
                .filter((member) => member.role === role)
                .map((member) => (
                  <span key={member.id} className="rounded-full border border-slate-200 px-2.5 py-1 text-xs dark:border-white/10">
                    {member.name}
                  </span>
                ))}
            </div>
            <Link href="/permissions" className="mt-4 inline-block text-sm font-medium text-cyan-600 dark:text-cyan-400">
              View permission matrix →
            </Link>
          </div>
        ))}
      </div>
    </RequirePermission>
  );
}
