'use client';

import { RequirePermission } from '@/components/require-permission';
import { PageHeader } from '@/components/page-header';
import { StatCard } from '@/components/stat-card';
import { LineChart } from '@/components/charts/line-chart';
import { StackedBarChart } from '@/components/charts/stacked-bar-chart';
import { cardClass, mutedTextClass } from '@/lib/ui';
import { formatCurrency } from '@/lib/ui';
import { treasuryAccounts, treasuryAllocation, treasuryBalanceSeries, treasuryStats } from '@/lib/mock/treasury';

export default function TreasuryPage() {
  const balanceSeries = treasuryBalanceSeries(30);

  return (
    <RequirePermission permission="treasury.view">
      <PageHeader title="Treasury" description="Reserves, operating capital, and yield deployments." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total treasury" value={formatCurrency(treasuryStats.total)} />
        <StatCard label="24h inflow" value={formatCurrency(treasuryStats.inflow24h)} deltaPositive delta="Deposits + yield" />
        <StatCard label="24h outflow" value={formatCurrency(treasuryStats.outflow24h)} deltaPositive={false} delta="Withdrawals + ops" />
        <StatCard label="Runway" value={`${treasuryStats.runwayMonths} months`} delta="At current burn rate" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.3fr_0.7fr]">
        <div className={cardClass}>
          <h2 className="text-xl font-semibold">Balance (30 days)</h2>
          <div className="mt-4">
            <LineChart labels={balanceSeries.labels} series={[{ label: 'Treasury balance', data: balanceSeries.values }]} formatValue={(v) => formatCurrency(v)} />
          </div>
        </div>
        <div className={cardClass}>
          <h2 className="text-xl font-semibold">Allocation</h2>
          <div className="mt-6">
            <StackedBarChart segments={treasuryAllocation} formatValue={(v) => formatCurrency(v)} />
          </div>
        </div>
      </div>

      <div className={cardClass}>
        <h2 className="text-xl font-semibold">Accounts</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:border-white/10 dark:text-slate-400">
                <th className="py-2 pr-4">Account</th>
                <th className="py-2 pr-4">Type</th>
                <th className="py-2 pr-4">Asset</th>
                <th className="py-2 pr-4 text-right">Balance</th>
              </tr>
            </thead>
            <tbody>
              {treasuryAccounts.map((account) => (
                <tr key={account.id} className="border-b border-slate-100 last:border-0 dark:border-white/5">
                  <td className="py-3 pr-4 font-medium">{account.name}</td>
                  <td className={`py-3 pr-4 ${mutedTextClass}`}>{account.type}</td>
                  <td className={`py-3 pr-4 ${mutedTextClass}`}>{account.asset}</td>
                  <td className="py-3 pr-4 text-right font-semibold">{formatCurrency(account.balance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </RequirePermission>
  );
}
