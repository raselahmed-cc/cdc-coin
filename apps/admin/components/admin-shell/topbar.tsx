import { MobileNav } from './mobile-nav';
import { ThemeToggle } from './theme-toggle';
import { RoleSwitcher } from './role-switcher';
import { LiveStatusBadge } from './live-status-badge';

export function Topbar() {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 dark:border-white/10 dark:bg-slate-950/60 sm:px-6">
      <div className="flex items-center gap-3">
        <MobileNav />
        <LiveStatusBadge />
      </div>
      <div className="flex items-center gap-3">
        <RoleSwitcher />
        <ThemeToggle />
      </div>
    </header>
  );
}
