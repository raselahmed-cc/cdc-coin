'use client';

import { useRouter, usePathname } from 'next/navigation';
import type { Route } from 'next';
import { useRole } from '@/lib/rbac';
import { NAV_GROUPS } from './nav-items';

export function MobileNav() {
  const router = useRouter();
  const pathname = usePathname();
  const { can } = useRole();

  return (
    <select
      value={pathname}
      onChange={(e) => router.push(e.target.value as Route)}
      className="rounded-full border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-white/10 dark:bg-slate-950/50 lg:hidden"
      aria-label="Navigate"
    >
      {NAV_GROUPS.flatMap((group) => group.items)
        .filter((item) => can(item.permission))
        .map((item) => (
          <option key={item.href} value={item.href}>
            {item.label}
          </option>
        ))}
    </select>
  );
}
