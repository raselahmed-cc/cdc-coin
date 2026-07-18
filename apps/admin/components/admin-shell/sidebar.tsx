'use client';

import Link from 'next/link';
import type { Route } from 'next';
import { usePathname } from 'next/navigation';
import { useRole } from '@/lib/rbac';
import { NAV_GROUPS } from './nav-items';
import { NavIcon } from './icons';

export function Sidebar() {
  const pathname = usePathname();
  const { can } = useRole();

  return (
    <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white px-4 py-6 lg:flex dark:border-white/10 dark:bg-slate-950/60">
      <Link href="/dashboard" className="mb-6 flex items-center gap-2 px-2">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-fuchsia-500/15 text-sm font-semibold text-fuchsia-500">
          C
        </div>
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-fuchsia-500">CDC Admin</p>
        </div>
      </Link>

      <nav className="flex-1 space-y-5 overflow-y-auto">
        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter((item) => can(item.permission));
          if (visibleItems.length === 0) return null;
          return (
            <div key={group.label}>
              <p className="px-2 text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-600">{group.label}</p>
              <div className="mt-1 space-y-0.5">
                {visibleItems.map((item) => {
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href as Route}
                      className={`flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-medium transition ${
                        active
                          ? 'bg-fuchsia-500/10 text-fuchsia-600 dark:text-fuchsia-400'
                          : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/5'
                      }`}
                    >
                      <NavIcon name={item.icon} />
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>
    </aside>
  );
}
