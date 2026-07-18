import { cardClass } from '@/lib/ui';
import { ThemeToggle } from './theme-toggle';
import { WalletButton } from './wallet-button';

export function DashboardHeader({ name }: { name: string }) {
  return (
    <header className={`flex flex-wrap items-center justify-between gap-3 ${cardClass}`}>
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.3em] text-cyan-600 dark:text-cyan-500">
          CDC Dashboard
        </p>
        <h1 className="text-2xl font-semibold">Welcome back, {name}</h1>
      </div>
      <div className="flex items-center gap-3">
        <ThemeToggle />
        <WalletButton />
      </div>
    </header>
  );
}
