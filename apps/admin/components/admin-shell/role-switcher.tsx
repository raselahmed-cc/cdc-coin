'use client';

import { ROLES, ROLE_LABELS, useRole, type Role } from '@/lib/rbac';

export function RoleSwitcher() {
  const { role, setRole } = useRole();

  return (
    <label className="flex items-center gap-2 text-sm" title="No auth/session backend exists yet - this simulates signing in as each role">
      <span className="hidden text-xs font-medium uppercase tracking-wide text-slate-400 sm:inline dark:text-slate-500">Demo role</span>
      <select
        value={role}
        onChange={(e) => setRole(e.target.value as Role)}
        className="rounded-full border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium outline-none focus:border-fuchsia-400 dark:border-white/10 dark:bg-slate-950/50"
      >
        {ROLES.map((r) => (
          <option key={r} value={r}>
            {ROLE_LABELS[r]}
          </option>
        ))}
      </select>
    </label>
  );
}
