'use client';

import { Fragment } from 'react';
import { RequirePermission } from '@/components/require-permission';
import { PageHeader } from '@/components/page-header';
import { cardClass, mutedTextClass } from '@/lib/ui';
import { DEFAULT_ROLE_PERMISSIONS, PERMISSION_GROUPS, ROLES, ROLE_LABELS, useCan, useRole, type Permission, type Role } from '@/lib/rbac';

export default function PermissionsPage() {
  const canManage = useCan('permissions.manage');
  const { permissionOverrides, setPermissionOverrides } = useRole();

  const toggle = (role: Role, permission: Permission) => {
    if (!canManage) return;
    setPermissionOverrides((current) => {
      const has = current[role].includes(permission);
      return {
        ...current,
        [role]: has ? current[role].filter((p) => p !== permission) : [...current[role], permission],
      };
    });
  };

  return (
    <RequirePermission permission="permissions.view">
      <PageHeader
        title="Permissions"
        description={
          canManage
            ? 'Toggle permissions per role. Changes apply to this session only - no backend persistence yet.'
            : 'Read-only. Your role cannot edit the permission matrix.'
        }
        actions={
          canManage ? (
            <button
              onClick={() => setPermissionOverrides(() => DEFAULT_ROLE_PERMISSIONS)}
              className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium dark:border-white/10"
            >
              Reset to defaults
            </button>
          ) : undefined
        }
      />

      <div className={cardClass}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-white/10">
                <th className={`py-2 pr-4 text-left text-xs font-semibold uppercase tracking-wide ${mutedTextClass}`}>Permission</th>
                {ROLES.map((role) => (
                  <th key={role} className={`px-2 py-2 text-center text-xs font-semibold uppercase tracking-wide ${mutedTextClass}`}>
                    {ROLE_LABELS[role]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PERMISSION_GROUPS.map((group) => (
                <Fragment key={group.label}>
                  <tr className="bg-slate-50 dark:bg-white/5">
                    <td colSpan={ROLES.length + 1} className="py-1.5 pl-1 text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                      {group.label}
                    </td>
                  </tr>
                  {group.permissions.map((permission) => (
                    <tr key={permission} className="border-b border-slate-100 last:border-0 dark:border-white/5">
                      <td className="py-2 pr-4">
                        <code className="text-xs">{permission}</code>
                      </td>
                      {ROLES.map((role) => {
                        const checked = permissionOverrides[role].includes(permission);
                        const locked = role === 'super_admin';
                        return (
                          <td key={role} className="px-2 py-2 text-center">
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={!canManage || locked}
                              onChange={() => toggle(role, permission)}
                              className="h-4 w-4 accent-cyan-500 disabled:opacity-50"
                              title={locked ? 'Super Admin always has full access' : undefined}
                            />
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </RequirePermission>
  );
}
