import { ROLE_LABELS, type Permission } from '@/lib/rbac';

export function AccessDenied({ permission, role }: { permission: Permission; role: string }) {
  return (
    <div className="rounded-[1.5rem] border border-rose-400/30 bg-rose-400/5 p-10 text-center">
      <p className="text-sm font-semibold uppercase tracking-[0.3em] text-rose-500">Access restricted</p>
      <h1 className="mt-3 text-2xl font-semibold">The {ROLE_LABELS[role as keyof typeof ROLE_LABELS] ?? role} role can&apos;t view this page</h1>
      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
        Missing permission <code className="rounded bg-slate-100 px-1.5 py-0.5 dark:bg-white/10">{permission}</code>.
        Switch roles from the top bar, or grant it from the Permissions page.
      </p>
    </div>
  );
}
