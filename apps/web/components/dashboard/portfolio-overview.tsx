import { balances, portfolioStats } from '@/lib/mock-data';
import { cardClass, mutedTextClass, tileClass } from '@/lib/ui';
import { shortenAddress } from '@/lib/hooks/use-wallet';

export function PortfolioOverview({ walletAddress }: { walletAddress: string | null }) {
  return (
    <section className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
      <div className={`${cardClass} bg-gradient-to-br from-cyan-500/10 via-white to-fuchsia-500/10 dark:from-cyan-500/10 dark:via-slate-900 dark:to-fuchsia-500/10`}>
        <div className="flex items-center justify-between">
          <div>
            <p className={`text-sm ${mutedTextClass}`}>Portfolio value</p>
            <p className="mt-2 text-4xl font-semibold">$184,230</p>
          </div>
          <div className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-sm font-medium text-emerald-500 dark:text-emerald-400">
            +12.4%
          </div>
        </div>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {balances.map((item) => (
            <div key={item.label} className={tileClass}>
              <p className={`text-sm ${mutedTextClass}`}>{item.label}</p>
              <p className="mt-2 text-xl font-semibold">{item.amount}</p>
              <p className="mt-1 text-sm text-cyan-600 dark:text-cyan-400">{item.change}</p>
            </div>
          ))}
        </div>
      </div>

      <div className={cardClass}>
        <div className="flex items-center justify-between">
          <div>
            <p className={`text-sm ${mutedTextClass}`}>Connected account</p>
            <p className="mt-1 font-semibold">{walletAddress ? shortenAddress(walletAddress) : 'No wallet connected'}</p>
          </div>
          <div
            className={`rounded-full px-3 py-1 text-sm font-medium ${
              walletAddress
                ? 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400'
                : `${mutedTextClass} bg-slate-100 dark:bg-white/5`
            }`}
          >
            {walletAddress ? 'Verified' : 'Not connected'}
          </div>
        </div>
        <div className="mt-6 space-y-3">
          {portfolioStats.map((stat) => (
            <div key={stat.label} className={`rounded-2xl border bg-gradient-to-r p-4 border-slate-200 dark:border-white/10 ${stat.accent}`}>
              <p className={`text-sm ${mutedTextClass}`}>{stat.label}</p>
              <p className="mt-1 text-2xl font-semibold">{stat.value}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
